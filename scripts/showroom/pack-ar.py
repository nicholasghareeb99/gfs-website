"""Pack stock Showroom USDZ assets offline. Requires usd-core and numpy."""
import argparse
import hashlib
import json
from pathlib import Path
import re
import tempfile
from zipfile import ZipFile

import numpy as np
from pxr import Sdf, Usd, UsdGeom, UsdValidation


# A scene can render in a permissive viewer even with invalid shader inputs.
# Check the packaged scene, including the referenced geometry and PNG layers.
_registry = UsdValidation.ValidationRegistry()
_validators = UsdValidation.ValidationContext(_registry.GetOrLoadAllValidators())


def write_package(source, output):
    # Keep the root layer text, including all Quick Look behaviors and targets.
    # Only convert referenced mesh layers. The USD writer handles 64-byte padding.
    with tempfile.TemporaryDirectory() as staging, ZipFile(source) as package:
        files = []
        for name in package.namelist():
            path = Path(staging) / name
            if not path.resolve().is_relative_to(Path(staging).resolve()):
                raise ValueError('Invalid package path')
            path.parent.mkdir(parents=True, exist_ok=True)
            data = package.read(name)
            if name == 'model.usda':
                path.write_bytes(data.replace(b'.usda@', b'.usdc@'))
            elif name.endswith('.usda'):
                layer = Sdf.Layer.CreateAnonymous('.usda')
                path = path.with_suffix('.usdc')
                if not layer.ImportFromString(data.decode()) or not layer.Export(str(path)):
                    raise ValueError(f'Cannot convert {name}')
            else:
                path.write_bytes(data)
            files.append(path)
        if files[0].name != 'model.usda':
            raise ValueError('Missing root layer')
        writer = Sdf.ZipFileWriter.CreateNew(str(output.resolve()))
        for path in files:
            if not writer.AddFile(str(path), path.relative_to(staging).as_posix()):
                raise ValueError(f'Cannot add {path.name}')
        if not writer.Save():
            raise ValueError('Cannot write USDZ')


def verify_tiles(stage, scene, meta):
    """Resolve the Quick Look actions and simulate the default mount in verify()."""
    scope = scene.GetChild('Behaviors')
    base = str(scene.GetPath()) + '/'

    def links(node, name):
        paths = node.GetRelationship(name).GetTargets()
        if not paths or any(not stage.GetPrimAtPath(p) for p in paths):
            raise ValueError(f'Broken {name} in {node.GetPath()}')
        return {str(p) for p in paths}

    def field(node, key):
        return node.GetAttribute(key).Get()

    def actions(name, hit=None):
        behavior = scope.GetChild(name)
        if not behavior or behavior.GetTypeName() != 'Preliminary_Behavior':
            raise ValueError(f'Missing behavior {name}')
        trigger, = links(behavior, 'triggers')
        trigger = stage.GetPrimAtPath(trigger)
        if hit is None:
            if field(trigger, 'info:id') != 'SceneTransition' or field(trigger, 'type') != 'enter':
                raise ValueError('Invalid initial gate state')
        elif (field(trigger, 'info:id') != 'TapGesture'
              or not hit <= links(trigger, 'affectedObjects')):
            raise ValueError('Wrong tap target')
        group, = links(behavior, 'actions')
        group = stage.GetPrimAtPath(group)
        if field(group, 'info:id') != 'Group' or field(group, 'type') != 'parallel':
            raise ValueError('Expected parallel gate actions')
        visibility = {'hide': set(), 'show': set()}
        moves = {}
        for path in links(group, 'actions'):
            action = stage.GetPrimAtPath(path)
            objects = links(action, 'affectedObjects')
            if field(action, 'info:id') == 'Visibility':
                visibility[field(action, 'type')].update(objects)
            elif field(action, 'info:id') == 'Transform' and field(action, 'type') == 'absolute':
                leaf, = objects
                target, = links(action, 'xformTarget')
                if leaf in moves or not np.isclose(field(action, 'duration'), meta['seconds']):
                    raise ValueError('Invalid gate timing or duplicate move')
                moves[leaf] = target
            else:
                raise ValueError('Unexpected Quick Look action')
        return visibility['hide'], visibility['show'], moves

    def matrix(path):
        return np.asarray(field(stage.GetPrimAtPath(path), 'xformOp:transform'), dtype=float)

    hidden, poses = set(), {}
    for index in range(meta['gates']):
        prefix = f'Gate_{index}_H'
        mounts = [p.GetName()[:-6] for p in scene.GetChildren()
                  if re.fullmatch(prefix + r'[01][01]_Leaf0', p.GetName())]
        if prefix + '00' not in mounts:
            raise ValueError('Missing default gate mount')
        moving = set()
        states = {}
        for mount in mounts:
            leaves = [str(p.GetPath()) for p in scene.GetChildren()
                      if re.fullmatch(mount + r'_Leaf\d+', p.GetName())]
            for leaf in leaves:
                shut, opened = matrix(leaf + '_ShutAt'), matrix(leaf + '_OpenAt')
                if not np.allclose(matrix(leaf), shut) or not np.allclose(shut[3], opened[3]):
                    raise ValueError('Gate hinge moved')
                if not np.allclose(shut, opened):
                    delta = np.linalg.inv(shut[:3, :3]) @ opened[:3, :3]
                    c, s = np.cos(np.radians(85)), np.sin(np.radians(85))
                    if not any(np.allclose(delta, [[c, 0, v], [0, 1, 0], [-v, 0, c]], atol=1e-6)
                               for v in (s, -s)):
                        raise ValueError('Gate must turn through 85 degrees')
                    moving.add(leaf)
                if mount.endswith('00'):
                    poses[leaf] = np.linalg.inv(shut) @ opened
            if not moving.intersection(leaves):
                raise ValueError('Stationary gate mount')
            for state in ('Open', 'Shut'):
                visible = {leaf + '/' + state for leaf in leaves}
                hit = {str(p.GetPath()) for path in visible for p in stage.GetPrimAtPath(path).GetChildren()}
                if not hit:
                    raise ValueError('Empty gate')
                visible.add(base + mount + '_' + state + '_Hardware')
                switches = {}
                for kind, bit in [('Flip', 1), ('Move', 2)]:
                    other = prefix + format(int(mount[-2:], 2) ^ bit, '02b')
                    if other in mounts:
                        tile = base + mount + '_' + state + '_' + kind
                        visible.add(tile)
                        switches[kind] = (tile, other)
                if not mount.endswith('00') or state == 'Open':
                    hidden.update(visible)
                states[mount, state] = visible, hit, switches
        for (mount, state), (visible, hit, switches) in states.items():
            tag = mount + '_' + state + '_'
            dest = 'Open' if state == 'Shut' else 'Shut'
            expected = {leaf: leaf + '_' + dest + 'At' for leaf in moving}
            if actions(tag + 'Tap', hit) != (visible, states[mount, dest][0], expected):
                raise ValueError('Incorrect gate open or close action')
            for kind, (tile, other) in switches.items():
                if actions(tag + kind + 'Tile', {tile}) != (visible, states[other, state][0], {}):
                    raise ValueError('Incorrect gate mount switch')
    if not poses or actions('StartState') != (hidden, set(), {}):
        raise ValueError('Incorrect starting gate visibility')
    return poses


def verify_gates(stage, meta):
    """Check the tap target and the moving parts together, including the return to closed."""
    if meta['gate'] != 'tap':
        return
    scene = stage.GetPrimAtPath('/Root/Scenes/Scene')
    if scene.GetChild("Behaviors"):
        return verify_tiles(stage, scene, meta)
    gates = [p for p in scene.GetChildren() if p.GetTypeName() == 'Preliminary_Behavior']
    if not gates or len(gates) != meta['gates']:
        raise ValueError('Wrong number of interactive gates')
    end = stage.GetEndTimeCode()
    if end <= 0 or not np.isclose(end / stage.GetTimeCodesPerSecond(), meta['seconds']):
        raise ValueError('Wrong gate duration')

    def targets(behavior, rel, kind):
        links = behavior.GetRelationship(rel).GetTargets()
        node = stage.GetPrimAtPath(links[0]) if len(links) == 1 else None
        if not node or node.GetAttribute('info:id').Get() != kind:
            raise ValueError(f'Invalid {kind} link')
        paths = node.GetRelationship('affectedObjects').GetTargets()
        if not paths or not all(stage.GetPrimAtPath(path) for path in paths):
            raise ValueError(f'Missing {kind} target')
        return set(paths)

    animated = {p.GetPath() for p in scene.GetChildren()
                if p.GetAttribute('xformOp:transform').GetNumTimeSamples() > 1}
    for gate in gates:
        targets(gate, 'triggers', 'TapGesture')
        parts = targets(gate, 'actions', 'StartAnimation')
        if not parts <= animated:
            raise ValueError('Gate action refers to stationary or shared parts')
        animated -= parts
        attrs = [stage.GetPrimAtPath(path).GetAttribute('xformOp:transform') for path in parts]
        closed, opened, returned = (np.array([attr.Get(t) for attr in attrs]) for t in (0, end/2, end))
        if not np.allclose(closed, returned, atol=1e-6, rtol=0):
            raise ValueError('Gate does not return to its closed position')
        # USD row vectors. A left or right swing is one common rotation plus
        # one common translation around the hinge, even for mirrored parts.
        for angle in np.radians([85, -85]):
            c, s = np.cos(angle), np.sin(angle)
            turn = np.array([[c, 0, s], [0, 1, 0], [-s, 0, c]])
            delta = opened[:, :, :3] - closed[:, :, :3] @ turn
            if (np.allclose(delta[:, :3], 0, atol=1e-6)
                    and np.allclose(delta[:, 3], delta[0, 3], atol=1e-6, rtol=0)
                    and abs(delta[0, 3, 1]) < 1e-6):
                break
        else:
            raise ValueError('Gate parts do not swing together through 85 degrees')
    if animated:
        raise ValueError('Moving parts outside the gate actions')


def verify(output, meta):
    with ZipFile(output) as package:
        if package.testzip() or any(f.compress_type or
                (f.header_offset + 30 + len(f.filename.encode()) + len(f.extra)) % 64
                for f in package.infolist()):
            raise ValueError('Corrupt archive or misaligned layers')
        root = package.read('model.usda')
        if meta['gate'] == 'tap' and (b'TapGesture' not in root or not (b'.timeSamples' in root or b'xformTarget' in root)):
            raise ValueError('Missing gate interaction')
    stage = Usd.Stage.Open(str(output.resolve()))
    if (not stage or not stage.GetDefaultPrim() or stage.GetCompositionErrors()
            or UsdGeom.GetStageMetersPerUnit(stage) != 1
            or UsdGeom.GetStageUpAxis(stage) != 'Y'):
        raise ValueError('USD scene or scale error')
    failures = [issue for issue in _validators.Validate(stage)
                if issue.GetType() == UsdValidation.ValidationErrorType.Error]
    if failures:
        raise ValueError(f'{output.name} failed {len(failures)} USD checks. '
                         f'First error: {failures[0].GetMessage()}')
    poses = verify_gates(stage, meta)
    # Measure actual transformed vertices. A declared bounding box alone cannot
    # catch the wrong file being referenced by a post or a fastener.
    meshes = []
    for prim in stage.Traverse():
        if not prim.IsA(UsdGeom.Mesh):
            continue
        mesh = UsdGeom.Mesh(prim)
        points = np.asarray(mesh.GetPointsAttr().Get(), dtype=np.float64)
        indices = np.asarray(mesh.GetFaceVertexIndicesAttr().Get())
        faces = np.asarray(mesh.GetFaceVertexCountsAttr().Get())
        if (not np.isfinite(points).all() or indices.min() < 0 or indices.max() >= len(points)
                or not (faces == 3).all() or len(indices) != 3 * len(faces)):
            raise ValueError('Invalid mesh')
        meshes.append((prim, points))
    for frame in [0, 60, 120]:
        transforms = UsdGeom.XformCache(Usd.TimeCode(frame))
        positions = []
        for prim, points in meshes:
            matrix = np.asarray(transforms.GetLocalToWorldTransform(prim))
            if poses:
                # Apple applies the visibility and transform actions at runtime.
                path = str(prim.GetPath())
                if path.startswith('/Root/Scenes/Scene/Gate_'):
                    leaf, state = path.split('/')[4:6]
                    current = 'Open' if frame == 60 else 'Shut'
                    key = '/Root/Scenes/Scene/' + leaf
                    if key in poses:
                        if state != current:
                            continue
                        if frame == 60:
                            matrix = matrix @ poses[key]
                    elif not leaf.endswith('_H00_' + current + '_Hardware'):
                        continue
            positions.append(points @ matrix[:3, :3] + matrix[3, :3])
        world = np.concatenate(positions) / .3048
        dims = np.ptp(world, axis=0)
        if not np.isfinite(world).all() or abs(world[:, 1].min()) > .015:
            raise ValueError('Fence is off the ground')
        if frame == 0 and not np.allclose(dims, meta['dimensionsFt'], atol=.12):
            raise ValueError('Package dimensions differ from viewer')
        if frame == 60 and meta['gate'] == 'tap' and dims[2] < 1.5:
            raise ValueError('Gate did not swing')


def main(source, dest):
    files = {}
    revision = None
    dest.mkdir()
    for meta_path in sorted(source.glob('*.json')):
        meta = json.loads(meta_path.read_text())
        key = meta_path.stem
        revision = revision or meta['revision']
        if (revision != meta['revision'] or not re.fullmatch(r'[a-z0-9-]+', revision)
                or not re.fullmatch(r'[0-9a-f]{64}', key) or key != meta['id']):
            raise ValueError('Mismatched revision or package key')
        output = dest / (key + '.usdz')
        write_package(meta_path.with_suffix('.usdz'), output)
        verify(output, meta)
        files[key] = dict(bytes=output.stat().st_size, sha256=hashlib.sha256(output.read_bytes()).hexdigest(),
                          gates=meta['gates'], seconds=meta['seconds'])
    if not files:
        raise ValueError('No stock packages')
    # Make the index available only after the whole batch has passed.
    (dest / (revision + '.json')).write_text(json.dumps(files, separators=(',', ':')))
    print(f'Checked {len(files)} packages for {revision}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path)
    parser.add_argument('dest', type=Path)
    args = parser.parse_args()
    main(args.source, args.dest)
