"""Run once as administrator on the VPS; preserve the existing restricted handler."""
from datetime import datetime, timezone
from pathlib import Path
import os
import re
import shutil
import subprocess
import tempfile

handler = Path('/usr/local/sbin/youcon-people-deploy')
if handler.is_symlink():
    raise SystemExit('Interrompido: o script é um link. Conferir o destino primeiro.')
original = handler.read_text()
if not original.splitlines() or not re.fullmatch(r'#!.*\bbash\s*', original.splitlines()[0]):
    raise SystemExit('Interrompido: confirmar primeiro o interpretador Bash do script.')
if 'YOUCON_PEOPLE_MAIN_DEPLOY_OK' in original:
    raise SystemExit('Interrompido: o protocolo principal já existe; não reaplicar.')
updated, targets = re.subn(r'(?m)^([ \t]*)youcon-people-preview([ \t]*)$', r'\1youcon-people\2', original)
updated, checks = re.subn(r'echo "YOUCON_PEOPLE_DEPLOY_OK"', 'echo "YOUCON_PEOPLE_MAIN_DEPLOY_OK"', updated)
update_line = '/usr/bin/docker service update \\\n'
if '--detach' not in updated:
    update_command = '/usr/bin/docker service update --detach=false \\\n'
elif updated.count('--detach') == 1 and re.search(r'(?m)^[ \t]*--detach=false[ \t]*\\$', updated):
    update_command = update_line
else:
    raise SystemExit('Interrompido: conferir a opção detach antes de alterar o script.')
if (targets != 1 or checks != 1 or updated.count(update_line) != 1
        or updated.rstrip().splitlines()[-1].strip() != 'youcon-people'):
    raise SystemExit('Interrompido sem alterações: o script difere da estrutura esperada.')

before = '''youcon_previous_image=$(/usr/bin/docker service inspect youcon-people --format '{{.Spec.TaskTemplate.ContainerSpec.Image}}')
if [[ ! "$youcon_previous_image" =~ ^ghcr\\.io/thiagocardim/plataforma-rh@sha256:[a-f0-9]{64}$ ]]; then
  echo 'A imagem anterior não permite recuperação pelo protocolo restrito.' >&2
  exit 1
fi
printf 'YOUCON_PEOPLE_PREVIOUS_IMAGE=%s\\n' "$youcon_previous_image"
'''
updated = updated.replace(update_line, before + update_command)
updated += '''
youcon_current_image=$(/usr/bin/docker service inspect youcon-people --format '{{.Spec.TaskTemplate.ContainerSpec.Image}}')
test "$youcon_current_image" = "$image"
printf 'YOUCON_PEOPLE_CURRENT_IMAGE=%s\\n' "$youcon_current_image"
'''

backup = handler.with_name(handler.name + '.backup-' + datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ'))
with tempfile.NamedTemporaryFile(mode='w', dir=handler.parent, delete=False) as temporary:
    temporary.write(updated)
    temporary_path = Path(temporary.name)
try:
    subprocess.run(['/bin/bash', '-n', str(temporary_path)], check=True)
    shutil.copy2(handler, backup)
    shutil.copystat(handler, temporary_path)
    original_stat = handler.stat()
    os.chown(temporary_path, original_stat.st_uid, original_stat.st_gid)
    temporary_path.replace(handler)
finally:
    temporary_path.unlink(missing_ok=True)
print('Script ajustado para youcon-people. Backup:', backup)
print('Nenhum deploy foi executado. Nenhuma chave ou regra sudo foi alterada.')
