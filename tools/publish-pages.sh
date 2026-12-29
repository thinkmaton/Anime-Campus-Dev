#!/usr/bin/env bash
# Run in the dedicated production job. No npm scripts execute in this job.
set -euo pipefail
[[ "$GITHUB_REPOSITORY" == thinkmaton/Anime-Campus-Dev ]] || exit 1
[[ "$GITHUB_REF" == refs/heads/main && "$GITHUB_SHA" =~ ^[0-9a-f]{40}$ ]] || exit 1
[[ "$GITHUB_EVENT_NAME" == push || "$GITHUB_EVENT_NAME" == workflow_dispatch ]] || exit 1
: "${PAGES_DEPLOY_KEY:?Missing pages-production environment secret}"
: "${RUNNER_TEMP:?}"
umask 077
keydir=$(mktemp -d "$RUNNER_TEMP/campus-key.XXXXXXXX")
trap 'rm -f "$keydir/id" "$keydir/hosts"; rmdir "$keydir"' EXIT
printf '%s\n' "$PAGES_DEPLOY_KEY" >"$keydir/id"
unset PAGES_DEPLOY_KEY
# GitHub's published Ed25519 host key. Never trust an unauthenticated scan.
printf '%s\n' 'github.com ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIOMqqnkVzrm0SdG6UOoqKLsabgH5C9okWi0dh2l9GKJl' >"$keydir/hosts"
export GIT_TERMINAL_PROMPT=0
export GIT_SSH_COMMAND="ssh -F /dev/null -o BatchMode=yes -o IdentitiesOnly=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile='$keydir/hosts' -i '$keydir/id'"
site="$RUNNER_TEMP/campus-site"
remote=git@github.com:thinkmaton/Anime-Campus.git
branch=refs/heads/gh-pages

case "${1:-}" in
  publish)
    # Rerunning a past workflow must never overwrite a newer source revision.
    latest=$(git ls-remote --exit-code https://github.com/thinkmaton/Anime-Campus-Dev.git refs/heads/main | cut -f1)
    if [[ "$latest" != "$GITHUB_SHA" ]]; then
      echo 'A newer main revision exists. Skipping this release.' >> "$GITHUB_STEP_SUMMARY"
      exit 0
    fi
    [[ ! -e "$site" ]] || exit 1
    git clone --depth 1 --single-branch --branch gh-pages "$remote" "$site"
    [[ -f "$site/.nojekyll" && -f "$site/index.html" ]] || exit 1
    git -C "$site" config user.name 'Anime Campus Deploy'
    git -C "$site" config user.email '101400467+thinkmaton@users.noreply.github.com'
    # Preserve unrelated repository metadata by stopping if the site ceases
    # to be deployment-only. Never reset or force-push the publication branch.
    while IFS= read -r -d '' file; do
      case "$file" in
        .nojekyll|assets/*|index.html|teacher.html|version.json|plane.svg|THIRD_PARTY.txt) ;;
        *) echo 'Unexpected content in the publication repository.' >&2; exit 1 ;;
      esac
    done < <(git -C "$site" ls-files -z)
    rsync -rc --delete --exclude='/.git' --exclude='/.nojekyll' dist/ "$site/"
    git -C "$site" add --all -- .
    git -C "$site" commit -m "Publish Anime-Campus-Dev@$GITHUB_SHA"
    git -C "$site" push "$remote" "HEAD:$branch"
    commit=$(git -C "$site" rev-parse HEAD)
    echo "commit=$commit" >> "$GITHUB_OUTPUT"
    echo "Published Dev $GITHUB_SHA as [site $commit](https://github.com/thinkmaton/Anime-Campus/commit/$commit)." >> "$GITHUB_STEP_SUMMARY"
    ;;
  rollback)
    [[ "${PUBLISHED_COMMIT:?}" =~ ^[0-9a-f]{40}$ ]] || exit 1
    [[ "$(git -C "$site" rev-parse HEAD)" == "$PUBLISHED_COMMIT" ]] || exit 1
    [[ "$(git -C "$site" config --get remote.origin.url)" == "$remote" ]] || exit 1
    if [[ "$(git ls-remote --exit-code "$remote" "$branch" | cut -f1)" != "$PUBLISHED_COMMIT" ]]; then
      echo 'A later deployment exists. Leaving it untouched.' >> "$GITHUB_STEP_SUMMARY"
      exit 0
    fi
    git -C "$site" revert --no-edit "$PUBLISHED_COMMIT"
    git -C "$site" push "$remote" "HEAD:$branch"
    echo "Verification failed. Restored the previous site with $(git -C "$site" rev-parse HEAD)." >> "$GITHUB_STEP_SUMMARY"
    ;;
  *) echo 'Usage: publish-pages.sh publish|rollback' >&2; exit 2 ;;
esac
