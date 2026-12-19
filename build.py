"""GitFree Build. Ejecutar solo en una máquina de compilación de confianza."""
import argparse
import hashlib
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import time
import zipfile

def detect(p):
    markers = {'unity':'ProjectSettings/ProjectVersion.txt','android':'gradlew',
               'node':'package.json','rust':'Cargo.toml','go':'go.mod',
               'godot':'project.godot','dotnet':'*.csproj','python':'pyproject.toml'}
    return [k for k,v in markers.items() if any(p.glob(v))]

def run(*cmd):
    print('>', *map(str,cmd),flush=True)
    subprocess.run(cmd, check=True, timeout=7200)

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('project',type=Path)
    parser.add_argument('--type',choices=['android','unity','node','go','python','rust','dotnet','godot'])
    parser.add_argument('--target',choices=['windows','linux'],default='windows')
    parser.add_argument('--trusted',action='store_true',help='Ejecutar el código de este proyecto en la máquina actual')
    parser.add_argument('--output',type=Path,default=Path('artifacts'))
    args=parser.parse_args()
    src=args.project.resolve(strict=True)
    kinds=detect(src)
    print('Detectado:',', '.join(kinds) or 'sin receta')
    if not args.trusted:
        print('Solo análisis. Revisa el código antes de usar --trusted en una VM aislada.')
        return
    kind=args.type or (kinds[0] if len(kinds)==1 else None)
    if kind not in kinds:
        parser.error('Selecciona --type y la carpeta del proyecto que contiene su manifiesto.')
    output=args.output.resolve()
    if output.is_relative_to(src):
        parser.error('Elige --output fuera del proyecto.')
    output.mkdir(parents=True,exist_ok=True)
    with tempfile.TemporaryDirectory() as temp:
        work=Path(temp)/'work'
        out=Path(temp)/'out'
        out.mkdir()
        def reject_links(folder,names):
            for name in names:
                if (Path(folder)/name).is_symlink():
                    raise ValueError('Revisa los enlaces simbólicos en '+folder)
            return set(names)&{'.git','node_modules','.gradle','.venv','__pycache__'}
        shutil.copytree(src,work,ignore=reject_links)
        os.chdir(work)
        try:
            if kind=='android':
                run(*(['gradlew.bat'] if os.name=='nt' else ['sh','gradlew']),'--no-daemon','assembleDebug')
                for apk in work.glob('**/build/outputs/apk/**/*.apk'):
                    dest=out/apk.relative_to(work)
                    dest.parent.mkdir(parents=True,exist_ok=True)
                    shutil.copyfile(apk,dest)
            elif kind=='unity':
                editor=os.environ.get('UNITY_EDITOR','Unity')
                win=args.target=='windows'
                exe=out/('Game.exe' if win else 'Game.x86_64')
                run(editor,'-batchmode','-quit','-projectPath',work,'-logFile','-',
                    '-buildWindows64Player' if win else '-buildLinux64Player',exe)
                if not exe.is_file():
                    raise RuntimeError('Unity no generó el ejecutable')
            elif kind=='node':
                npm='npm.cmd' if os.name=='nt' else 'npm'
                run(npm,'ci')
                run(npm,'run','build')
                folder=next(d for d in ['dist','build','out'] if Path(d).is_dir())
                shutil.copytree(folder,out,dirs_exist_ok=True,symlinks=True)
            elif kind=='go':
                run('go','build','-o',out/('app.exe' if os.name=='nt' else 'app'),'.')
            elif kind=='rust':
                run('cargo','build','--release','--locked')
                for binary in Path('target/release').iterdir():
                    if binary.is_file() and (binary.suffix=='.exe' or (not binary.suffix and os.access(binary,os.X_OK))):
                        shutil.copy2(binary,out)
            elif kind=='dotnet':
                run('dotnet','publish','-c','Release','-o',out)
            elif kind=='python':
                run(sys.executable,'-m','pip','wheel','--no-deps','--wheel-dir',out,'.')
            elif kind=='godot':
                win=args.target=='windows'
                run(os.environ.get('GODOT_EDITOR','godot'),'--headless','--export-release',
                    'Windows Desktop' if win else 'Linux',out/('Game.exe' if win else 'Game.x86_64'))
            paths=list(out.rglob('*'))
            if any(f.is_symlink() for f in paths) or not any(f.is_file() and f.stat().st_size for f in paths):
                raise RuntimeError('Salida vacía o con enlaces simbólicos')
            archive=output/f'{src.name}-{kind}-{time.time_ns()}.zip'
            with zipfile.ZipFile(archive,'x',zipfile.ZIP_DEFLATED) as z:
                for f in paths:
                    if f.is_file():
                        z.write(f,f.relative_to(out))
            with archive.open('rb') as f:
                digest=hashlib.file_digest(f,'sha256').hexdigest()
            archive.with_suffix('.sha256').write_text(digest+'  '+archive.name+'\n')
            print(archive,digest)
        finally:
            os.chdir(src)

if __name__=='__main__':
    main()
