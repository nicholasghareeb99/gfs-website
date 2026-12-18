"""Exercise invalid Quick Look actions on single and double gate packages in memory."""
import argparse
import json
from pathlib import Path
import runpy

from pxr import Gf, Usd

verify = runpy.run_path(str(Path(__file__).with_name('pack-ar.py')))['verify_gates']


def check(file, meta):
    stage = Usd.Stage.Open(str(file.resolve()))
    stage.SetEditTarget(stage.GetSessionLayer())
    root = '/Root/Scenes/Scene/'

    def prim(path):
        return stage.GetPrimAtPath(root + path)

    if not prim('Behaviors'):
        return False
    verify(stage, meta)
    trigger = prim('Behaviors/Gate_0_H00_Shut_Tap/Trigger')
    leaf = prim('Gate_0_H00_Leaf0_OpenAt')
    actions = prim('Behaviors/Gate_0_H00_Open_Tap/Run').GetRelationship('actions').GetTargets()
    move = next(stage.GetPrimAtPath(path) for path in actions
                if stage.GetPrimAtPath(path).GetAttribute('info:id').Get() == 'Transform')
    start = prim('Behaviors/StartState/Action0')
    for label, change in [
        ('missing target', lambda: trigger.GetRelationship('affectedObjects').SetTargets(['/Missing'])),
        ('shifted hinge', lambda: leaf.GetAttribute('xformOp:transform').Set(
            Gf.Matrix4d(1).SetTranslate(Gf.Vec3d(0, 1, 0)))),
        ('no return', lambda: move.GetRelationship('xformTarget').SetTargets([leaf.GetPath()])),
        ('initial visibility', lambda: start.GetAttribute('type').Set('show')),
    ]:
        change()
        try:
            verify(stage, meta)
        except ValueError:
            pass
        else:
            raise AssertionError(f'{file.name} accepted {label}')
        stage.GetSessionLayer().Clear()
        verify(stage, meta)
    return True


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('packed', type=Path)
    args = parser.parse_args()
    count = 0
    for path in args.source.glob('*.json'):
        data = json.loads(path.read_text())
        if data['gate'] == 'tap':
            count += check(args.packed / (path.stem + '.usdz'), data)
    if not count:
        raise ValueError('No interactive tile packages found')
    print(f'Rejected four invalid changes to each of {count} packages')
