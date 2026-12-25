#!/bin/bash
set -e

CWD="$(cd -P -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
cd "$CWD/../"

new_tag="$1"

# Old deploy
# sudo docker build . --tag ghcr.io/lemmyms/lemmyms-ui:$new_tag --platform=linux/amd64 --push
# sudo docker build . --tag ghcr.io/lemmyms/lemmyms-ui:$new_tag --platform=linux/amd64
# sudo docker push ghcr.io/lemmyms/lemmyms-ui:$new_tag

# Upgrade version
pnpm version $new_tag
git push

git tag $new_tag
git push origin $new_tag
