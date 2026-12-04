#!/usr/bin/env bash

set -uo pipefail

# hostlist='bh4tdv.nrlptt.com'
hostlist='39.106.62.160 nrlptt.com ba1gm.nrlptt.com nrlptt.bd4vki.xyz www.bg1vif.com  bd4vki.nrlptt.com  nrl.bd4two.site   ham.73ham.com js.nrlptt.com www.bg1vif.com yz.hamuv.com  usa.nrlptt.com ah.nrlptt.com  '

# 调试单机时可覆盖：
#hostlist='js.nrlptt.com nrlptt.com'

#hostlist='nrl.bd4two.site'

#hostlist='bh1osw.nrlptt.com'
#hostlist='nrlptt.bd4vki.xyz'
#hostlist='nrlptt.com'
#hostlist='bd4vki.nrlptt.com'
#hostlist='yz.hamuv.com'
#hostlist='www.bg1vif.com'
#hostlist='ah.nrlptt.com'

#hostlist="182.92.158.141"

timestamp="$(date '+%Y%m%d%H%M%S')"
release_name="www.${timestamp}"
dist_pkg="/tmp/nrllink-dist.${timestamp}.tar.gz"
remote_pkg="/tmp/$(basename "${dist_pkg}")"

# 可选：打包并同步当前工程到内网机
docker_host="192.168.35.40"
docker_target="/root/nrllink/nrllink/www"

# SSH 连接参数：超时快速失败，不交互等待密码/确认指纹
ssh_opts=(
  -o ConnectTimeout=10
  -o ServerAliveInterval=10
  -o ServerAliveCountMax=3
  -o BatchMode=yes
)

# 可选：vp check
# 可选：vp build

if [ ! -d dist ]; then
  echo "dist 目录不存在，先执行构建（vp build）"
  vp build || { echo "build failed" >&2; exit 1; }
fi

cleanup() {
  rm -f "${dist_pkg}"
}
trap cleanup EXIT

echo "packing dist once: ${dist_pkg} ..."
tar -C dist -czf "${dist_pkg}" . || { echo "pack failed" >&2; exit 1; }

succeeded=()
failed=()

# 部署到内网 docker 机
deploy_docker() {
  local host="$1"
  scp "${ssh_opts[@]}" "${dist_pkg}" "root@${host}:${remote_pkg}" || return 1
  ssh "${ssh_opts[@]}" "root@${host}" "rm -rf '${docker_target}' && mkdir -p '${docker_target}' && tar -xzf '${remote_pkg}' -C '${docker_target}' && rm -f '${remote_pkg}'"
}

# 部署到公网服务器：解压到新目录后原子切换
deploy_host() {
  local host="$1"
  scp "${ssh_opts[@]}" "${dist_pkg}" "root@${host}:${remote_pkg}" || return 1
  ssh "${ssh_opts[@]}" "root@${host}" "
    set -e
    mkdir -p '/nrllink/${release_name}'
    tar -xzf '${remote_pkg}' -C '/nrllink/${release_name}'
    rm -f '${remote_pkg}'
    cd /nrllink
    if [ -d www ]; then mv www 'www.bak.${timestamp}'; fi
    mv '${release_name}' www
  "
}

run_deploy() {
  local fn="$1" host="$2"
  echo "==> deploying to ${host} ..."
  if "${fn}" "${host}"; then
    echo "==> ${host} OK"
    succeeded+=("${host}")
  else
    echo "==> ${host} FAILED" >&2
    failed+=("${host}")
  fi
}

run_deploy deploy_docker "${docker_host}"

# 去重后逐台部署，单台失败不影响其他
declare -A seen=()
for host in $hostlist; do
  [ -n "${seen[$host]:-}" ] && continue
  seen[$host]=1
  run_deploy deploy_host "${host}"
done

echo
echo "deploy finished. success: ${#succeeded[@]}, failed: ${#failed[@]}"
if [ "${#failed[@]}" -gt 0 ]; then
  printf '  failed: %s\n' "${failed[@]}" >&2
  exit 1
fi
