#!/bin/bash
set -e

CWD="$(cd -P -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
cd "$CWD/../"

sudo docker build . --tag ghcr.io/lemmyms/lemmyms-ui:dev
sudo docker push ghcr.io/lemmyms/lemmyms-ui:dev
