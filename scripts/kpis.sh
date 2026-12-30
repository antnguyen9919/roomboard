#!/usr/bin/env bash
# Measures the pipeline from GitHub's own records: one CSV row per run on main, then a summary.
# Needs the GitHub CLI and jq. Usage: kpis.sh <owner/repo> [file with saved runs, for testing]
set -euo pipefail
repo=${1:?owner/repo}

runs() {
  gh api "repos/$repo/actions/workflows/pipeline.yml/runs?branch=main&event=push&per_page=50" --jq '.workflow_runs[] | [.id, .head_commit.timestamp, .head_sha[0:7]] | @tsv' |
    while IFS=$'\t' read -r id commit sha; do
      gh api "repos/$repo/actions/runs/$id/jobs?filter=latest" | jq -c --arg commit "$commit" --arg sha "$sha" '{sha: $sha, commit: $commit, jobs: [.jobs[] | {name, conclusion, started_at, completed_at}]}'
    done
}

{ if [[ -n ${2:-} ]]; then cat "$2"; else runs; fi; } | jq -rs '
  def t: sub("\\.[0-9]+"; "") | if endswith("Z") then fromdateiso8601 else (.[0:19] + "Z" | fromdateiso8601) - ((.[19:22] | tonumber) * 3600 + (.[23:25] | tonumber) * 60) end;
  def job($n): .jobs[] | select(.name == $n);
  def median: sort | if length == 0 then null elif length % 2 == 1 then .[length / 2 | floor] else (.[length / 2 - 1] + .[length / 2]) / 2 end;
  [ .[] | (job("Deploy to production") // {}) as $p | (job("Deploy to staging") // {}) as $s
    | {sha, commit, staging: ($s.conclusion // "-"), production: ($p.conclusion // "-"),
       to_staging: (if $s.conclusion == "success" then ($s.completed_at | t) - (.commit | t) else null end),
       lead: (if $p.conclusion == "success" then ($p.completed_at | t) - (.commit | t) else null end),
       approval: (if $p.conclusion == "success" then ($p.started_at | t) - ($s.completed_at | t) else null end)} ] as $r
  | (["commit", "time", "staging", "production", "commit_to_staging_s", "lead_time_s", "of_that_waiting_for_approval_s"] | @csv),
    ($r[] | [.sha, .commit, .staging, .production, .to_staging, .lead, .approval] | @csv),
    "",
    "production deployments: \([$r[] | select(.production == "success")] | length)",
    "failed production deployments: \([$r[] | select(.production == "failure")] | length)",
    "stopped before production: \([$r[] | select(.production != "success" and .production != "failure")] | length)",
    "median commit to staging: \([$r[].to_staging | values] | median) s",
    "median lead time: \([$r[].lead | values] | median) s"'
