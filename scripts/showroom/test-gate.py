"""Synthetic Quick Look gate tests, with the same dependencies as pack-ar.py."""
from pathlib import Path
import runpy
import unittest

from pxr import Gf, Sdf, Usd, UsdGeom


verify = runpy.run_path(str(Path(__file__).with_name('pack-ar.py')))['verify_gates']
META = dict(gate='tap', gates=1, seconds=5)


class GateTest(unittest.TestCase):
    def setUp(self):
        self.stage = stage = Usd.Stage.CreateInMemory()
        stage.SetTimeCodesPerSecond(24)
        stage.SetEndTimeCode(120)
        root = '/Root/Scenes/Scene/'
        gate = stage.DefinePrim(root + 'Gate_0', 'Preliminary_Behavior')
        self.parts = []
        for name, x in [('Board', 0.5), ('Pull', 1.0)]:
            op = UsdGeom.Xform.Define(stage, root + name).AddTransformOp()
            start = Gf.Matrix4d(1).SetTranslate(Gf.Vec3d(x, 0, 0))
            turn = Gf.Matrix4d(1).SetRotate(Gf.Rotation(Gf.Vec3d(0, 1, 0), -85))
            op.Set(start, 0)
            op.Set(start * turn, 60)
            op.Set(start, 120)
            self.parts.append(op)
        for name, relation, kind in [('Tap', 'triggers', 'TapGesture'), ('Swing', 'actions', 'StartAnimation')]:
            node = stage.DefinePrim(gate.GetPath().AppendChild(name))
            gate.CreateRelationship(relation).SetTargets([node.GetPath()])
            node.CreateAttribute('info:id', Sdf.ValueTypeNames.Token).Set(kind)
            rel = node.CreateRelationship('affectedObjects')
            rel.SetTargets([root + 'Pull'] if name == 'Tap' else [root + 'Pull', root + 'Board'])
            setattr(self, name, rel)

    def test_complete(self):
        verify(self.stage, META)

    def test_missing_target(self):
        self.Tap.SetTargets(['/Root/Missing'])
        with self.assertRaisesRegex(ValueError, 'Missing TapGesture'):
            verify(self.stage, META)

    def test_loose_pull(self):
        pull = self.parts[1]
        middle = pull.Get(60)
        middle.SetTranslateOnly(middle.ExtractTranslation() + Gf.Vec3d(0.005, 0, 0))
        pull.Set(middle, 60)
        with self.assertRaisesRegex(ValueError, 'swing together'):
            verify(self.stage, META)

    def test_stuck(self):
        for part in self.parts:
            part.Set(part.Get(0), 60)
        with self.assertRaisesRegex(ValueError, 'swing together'):
            verify(self.stage, META)

    def test_no_return(self):
        self.parts[0].Set(self.parts[0].Get(60), 120)
        with self.assertRaisesRegex(ValueError, 'return'):
            verify(self.stage, META)

    def test_unlinked_part(self):
        self.Swing.SetTargets(['/Root/Scenes/Scene/Board'])
        with self.assertRaisesRegex(ValueError, 'outside'):
            verify(self.stage, META)


if __name__ == '__main__':
    unittest.main()
