#!/usr/bin/env bash
set -Eeuo pipefail
cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.."
source scripts/service-common.sh
local_only=0
case ${1:-} in
 --help) echo 'Usage: scripts/update.sh [--local]'; exit;;
 --local) local_only=1; shift;;
esac
(($# == 0)) || die 'Unknown option; see --help'
step 'Checking installed service and source checkout'
preflight
[[ -f $config/bind && -f $unit && -x $binary ]] || die 'Run scripts/install.sh first'
bind=$(<"$config/bind"); validate_bind "$bind"
if ((local_only)); then step 'Using current workspace sources (no Git fetch)'; else
 [[ -z $(git status --porcelain) ]] || die 'Checkout is dirty; commit changes or use --local intentionally'
 step 'Fetching EastMesh main; only fast-forward updates are allowed'
 if command -v gh >/dev/null && gh auth status --hostname github.com >/dev/null 2>&1; then
  git -c credential.helper= -c 'credential.helper=!gh auth git-credential' fetch https://github.com/eastmesh/meshcore-timeline.git refs/heads/main
 else
  git fetch https://github.com/eastmesh/meshcore-timeline.git refs/heads/main
 fi
 git merge --ff-only FETCH_HEAD
 [[ $(git rev-parse HEAD) == "$(git rev-parse FETCH_HEAD)" ]] || die 'Checkout has local commits; refusing to deploy as upstream'
fi
build
if [[ -f $config/tray ]]; then install_tray; fi
activate "$bind"
step 'Update complete (companion configuration and history preserved)'
