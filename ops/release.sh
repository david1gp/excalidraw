#!/usr/bin/env bash
set -euo pipefail

changelogs_dir="changelogs"
package_json="package.json"
package_version_file="src/packageVersion.ts"
repository="david1gp/excalidraw"

if [[ "$(git symbolic-ref --quiet --short HEAD || true)" != "main" ]]; then
  printf 'Error: releases run only on the main branch.\n' >&2
  exit 1
fi

working_tree_status="$(git status --porcelain)"
if [[ -n "$working_tree_status" ]]; then
  printf 'Error: the working tree is not clean. Commit or remove these changes first:\n%s\n' "$working_tree_status" >&2
  exit 1
fi

if ! command -v gh >/dev/null 2>&1; then
  printf 'Error: GitHub CLI is not installed or unavailable.\n' >&2
  exit 1
fi

if ! gh auth status --hostname github.com >/dev/null 2>&1; then
  printf 'Error: GitHub CLI is not authenticated for github.com.\n' >&2
  exit 1
fi

if [[ $# -gt 1 ]]; then
  printf 'Error: provide zero or one argument for the next version.\n' >&2
  exit 1
fi

if [[ $# -eq 1 && ! "$1" =~ ^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$ ]]; then
  printf 'Error: the version must look like 1.2.3, without "v" or a suffix.\n' >&2
  exit 1
fi

current_version="$(jq -r '.version' "$package_json")"
changelog_body="$(git cliff --unreleased --strip all | sed '1{/^## \[unreleased\]$/d};2{/^$/d}')"

if [[ -z "$changelog_body" || "$changelog_body" == *"No commits found"* ]]; then
  printf 'No new commits since the last release.\n' >&2
  exit 1
fi

release_tags="$(git tag --list 'v*')"

if [[ $# -eq 1 ]]; then
  new_version="$1"
elif [[ -z "$release_tags" ]]; then
  # The first release publishes the version that is already in package.json.
  new_version="$current_version"
else
  IFS='.' read -r major minor patch <<<"$current_version"
  if [[ "$changelog_body" == *"### Features"* ]]; then
    new_version="$major.$((minor + 1)).0"
  else
    new_version="$major.$minor.$((patch + 1))"
  fi
fi

tag="v$new_version"
if git rev-parse --quiet --verify "refs/tags/$tag" >/dev/null; then
  printf 'Error: tag %s already exists locally.\n' "$tag" >&2
  exit 1
fi

# ls-remote --exit-code returns 2 for "no such ref"; any other failure means origin could not be asked.
remote_status=0
git ls-remote --exit-code origin "refs/tags/$tag" >/dev/null || remote_status=$?
if [[ $remote_status -eq 0 ]]; then
  printf 'Error: tag %s already exists on origin.\n' "$tag" >&2
  exit 1
fi
if [[ $remote_status -ne 2 ]]; then
  printf 'Error: unable to read the tags of origin.\n' >&2
  exit 1
fi

date_now="$(date +%Y-%m-%d)"
changelog_file="$changelogs_dir/${date_now}_v${new_version}.md"

# The tree was clean at the start, so a failure before the commit can put it back.
restore_files() {
  git restore --staged --worktree -- "$package_json" "$package_version_file"
  git rm --quiet --cached --ignore-unmatch -- "$changelog_file"
  rm -f "$changelog_file" "$package_json.tmp"
}
trap restore_files EXIT

mkdir -p "$changelogs_dir"
printf '## [%s] - %s\n\n%s\n' "$new_version" "$date_now" "$changelog_body" >"$changelog_file"

jq --arg version "$new_version" '.version = $version' "$package_json" >"$package_json.tmp"
mv "$package_json.tmp" "$package_json"
printf 'export const packageVersion = "%s"\nexport const PACKAGE_VERSION = packageVersion\n' "$new_version" >"$package_version_file"

bun run format:check
bun run lint
bun run build
bun run type-check
bun run test

git add "$changelog_file" "$package_json" "$package_version_file"
git commit -m "chore(release): $tag"
trap - EXIT
git tag -a "$tag" -m "Release $tag"
# Only this tag: every pushed v* tag starts a publish.
if ! git push --atomic origin main "refs/tags/$tag"; then
  printf 'Error: the push failed. To undo the local release commit and tag:\n  git tag -d %s && git reset --keep HEAD~1\n' "$tag" >&2
  exit 1
fi
gh release create "$tag" --title "$tag" --notes-file "$changelog_file" --repo "$repository"
