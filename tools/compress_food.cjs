const fs = require('fs');
const path = require('path');
const draco = require('draco3d');

async function main() {
  const encoderModule = await draco.createEncoderModule({});
  const filenames = process.argv.slice(2);
  if (!filenames.length) filenames.push(...['pizza','pasta','sandwich'].map(dish => 'dish_' + dish + '.glb'));
  for (const dish of filenames) {
    const filename = path.join('public/models', dish);
    const input = fs.readFileSync(filename);
    const jsonLength = input.readUInt32LE(12);
    const gltf = JSON.parse(input.subarray(20, 20 + jsonLength).toString());
    if (gltf.extensionsRequired?.includes('KHR_draco_mesh_compression')) continue;
    const binary = input.subarray(28 + jsonLength);
    const oldViews = gltf.bufferViews;
    const views = [];
    const chunks = [];
    let size = 0;
    function append(data) {
      const pad = (4 - size % 4) % 4;
      if (pad) chunks.push(Buffer.alloc(pad));
      size += pad;
      const id = views.length;
      views.push({ buffer: 0, byteOffset: size, byteLength: data.length });
      chunks.push(data);
      size += data.length;
      return id;
    }
    function accessor(index) {
      const a = gltf.accessors[index];
      const view = oldViews[a.bufferView];
      const width = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
      const Constructor = { 5126: Float32Array, 5125: Uint32Array, 5123: Uint16Array }[a.componentType];
      const start = (view.byteOffset || 0) + (a.byteOffset || 0);
      const copy = Uint8Array.from(binary.subarray(start, start + a.count * width * Constructor.BYTES_PER_ELEMENT));
      return new Constructor(copy.buffer);
    }
    for (const mesh of gltf.meshes) for (const primitive of mesh.primitives) {
      const encoder = new encoderModule.Encoder();
      const builder = new encoderModule.MeshBuilder();
      const target = new encoderModule.Mesh();
      const faces = accessor(primitive.indices);
      builder.AddFacesToMesh(target, faces.length / 3, Int32Array.from(faces));
      const attributes = {};
      for (const [semantic, index] of Object.entries(primitive.attributes)) {
        const type = { POSITION: encoderModule.POSITION, NORMAL: encoderModule.NORMAL, TEXCOORD_0: encoderModule.TEX_COORD, TEXCOORD_1: encoderModule.TEX_COORD }[semantic] ?? encoderModule.GENERIC;
        const components = {SCALAR:1,VEC2:2,VEC3:3,VEC4:4}[gltf.accessors[index].type];
        attributes[semantic] = builder.AddFloatAttributeToMesh(target, type, gltf.accessors[index].count, components, accessor(index));
      }
      encoder.SetSpeedOptions(5, 5);
      encoder.SetAttributeQuantization(encoderModule.POSITION, 15);
      encoder.SetAttributeQuantization(encoderModule.NORMAL, 10);
      encoder.SetAttributeQuantization(encoderModule.TEX_COORD, 14);
      const encoded = new encoderModule.DracoInt8Array();
      const length = encoder.EncodeMeshToDracoBuffer(target, encoded);
      if (length <= 0) throw new Error('Draco encoding failed');
      const bytes = Buffer.alloc(length);
      for (let i = 0; i < length; i++) bytes[i] = encoded.GetValue(i) & 255;
      primitive.extensions = { KHR_draco_mesh_compression: { bufferView: append(bytes), attributes } };
      [encoded, target, builder, encoder].forEach(value => encoderModule.destroy(value));
    }
    for (const image of gltf.images) {
      const old = oldViews[image.bufferView];
      image.bufferView = append(binary.subarray(old.byteOffset || 0, (old.byteOffset || 0) + old.byteLength));
    }
    for (const a of gltf.accessors) { delete a.bufferView; delete a.byteOffset; }
    gltf.bufferViews = views;
    gltf.buffers = [{ byteLength: size }];
    gltf.extensionsUsed = [...new Set([...(gltf.extensionsUsed || []), 'KHR_draco_mesh_compression'])];
    gltf.extensionsRequired = ['KHR_draco_mesh_compression'];
    let json = Buffer.from(JSON.stringify(gltf));
    json = Buffer.concat([json, Buffer.alloc((4 - json.length % 4) % 4, 32)]);
    let body = Buffer.concat(chunks);
    body = Buffer.concat([body, Buffer.alloc((4 - body.length % 4) % 4)]);
    const header = Buffer.alloc(20);
    header.write('glTF'); header.writeUInt32LE(2, 4); header.writeUInt32LE(28 + json.length + body.length, 8);
    header.writeUInt32LE(json.length, 12); header.writeUInt32LE(0x4e4f534a, 16);
    const binHeader = Buffer.alloc(8); binHeader.writeUInt32LE(body.length); binHeader.writeUInt32LE(0x004e4942, 4);
    fs.writeFileSync(filename, Buffer.concat([header, json, binHeader, body]));
    console.log(dish, input.length, '->', fs.statSync(filename).size);
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
