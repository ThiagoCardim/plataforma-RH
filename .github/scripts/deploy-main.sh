#!/usr/bin/env bash
set -euo pipefail

# Only the restricted stdin protocol is used. Never request a remote shell.
: "${DEPLOY_KEY:?Missing existing deploy key}"
: "${DEPLOY_DIGEST:?Missing validated build digest}"
[[ "$DEPLOY_DIGEST" =~ ^sha256:[a-f0-9]{64}$ ]]
repository=ghcr.io/thiagocardim/plataforma-rh
expected_image="$repository@$DEPLOY_DIGEST"
umask 077
deploy_tmp=$(mktemp -d)
trap 'rm -rf "$deploy_tmp"' EXIT
printf '%s\n' "$DEPLOY_KEY" > "$deploy_tmp/key"
printf '%s\n' '31.97.246.235 ssh-ed25519 AAAAC3NzaC1lZDI1NTE5AAAAIEk3IGMGXq4TixIr/vZBuQpwO2m8apQB/DSiYsLPfWZo' > "$deploy_tmp/known_hosts"
ssh_args=(-T -i "$deploy_tmp/key" -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile="$deploy_tmp/known_hosts" -o ConnectTimeout=15 deploy-people@31.97.246.235)

handshake=$(printf 'check\n' | ssh "${ssh_args[@]}")
if [[ "$handshake" != YOUCON_PEOPLE_MAIN_DEPLOY_OK ]]; then
  echo '::error::Main-service handler not confirmed. No digest sent; no service update attempted.'
  exit 1
fi

verify_access() {
  local login_code hall_response hall_code hall_redirect
  login_code=$(curl --silent --show-error --max-time 15 --retry 3 --retry-delay 2 --retry-all-errors -o /dev/null -w '%{http_code}' https://rh.youconprojetos.com.br/login) || return 1
  [[ "$login_code" == 200 ]] || return 1
  hall_response=$(curl --silent --show-error --max-time 15 --retry 3 --retry-delay 2 --retry-all-errors -o /dev/null -w '%{http_code} %{redirect_url}' https://rh.youconprojetos.com.br/hall-de-destaques) || return 1
  hall_code=${hall_response%% *}
  hall_redirect=${hall_response#* }
  [[ "$hall_code" =~ ^30[2378]$ ]] || return 1
  [[ "$hall_redirect" == https://rh.youconprojetos.com.br/login || "$hall_redirect" == https://rh.youconprojetos.com.br/login\?* ]]
}

recover_previous() {
  local previous_image previous_digest
  previous_image=$(sed -n 's/^YOUCON_PEOPLE_PREVIOUS_IMAGE=//p' "$deploy_tmp/deploy.log" | head -n 1)
  previous_digest=${previous_image#"$repository@"}
  if [[ "$previous_image" != "$repository@"* || ! "$previous_digest" =~ ^sha256:[a-f0-9]{64}$ ]]; then
    echo '::error::No validated previous image recorded. Administrative recovery is required; no other service was touched.'
    return 1
  fi
  echo 'Restoring the previous main-service image through the same restricted handler.'
  if ! printf '%s\n' "$previous_digest" | ssh "${ssh_args[@]}" | tee "$deploy_tmp/recovery.log"; then
    echo '::error::Recovery command failed. Inspect the main service before another deployment.'
    return 1
  fi
  if ! grep -Fxq "YOUCON_PEOPLE_CURRENT_IMAGE=$previous_image" "$deploy_tmp/recovery.log" || ! verify_access; then
    echo '::error::Recovery could not be fully verified. Inspect the main service before another deployment.'
    return 1
  fi
  printf 'Recovered previous image: %s\n' "$previous_image" >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
}

if ! verify_access; then
  echo '::error::Current main-domain HTTPS/login protection could not be verified. No update attempted.'
  exit 1
fi

if ! printf '%s\n' "$DEPLOY_DIGEST" | ssh "${ssh_args[@]}" | tee "$deploy_tmp/deploy.log"; then
  echo '::error::Main-service update failed.'
  recover_previous || true
  exit 1
fi
current_image=$(sed -n 's/^YOUCON_PEOPLE_CURRENT_IMAGE=//p' "$deploy_tmp/deploy.log")
if [[ "$current_image" != "$expected_image" ]] || ! verify_access; then
  echo '::error::Image identity or HTTPS/login verification failed after deployment.'
  recover_previous || true
  exit 1
fi
{
  printf 'Main-service verified image: %s\n' "$current_image"
  printf 'Previous image: %s\n' "$(sed -n 's/^YOUCON_PEOPLE_PREVIOUS_IMAGE=//p' "$deploy_tmp/deploy.log" | head -n 1)"
  printf 'Revision: %s\n' "${GITHUB_SHA:-unknown}"
  printf 'HTTPS/login guard verified: https://rh.youconprojetos.com.br\n'
} >> "${GITHUB_STEP_SUMMARY:-/dev/null}"
