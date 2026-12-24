import type { MeshAttributeInterface } from '../../interfaces/scene/scene.interfaces';

export class Mesh {
  public static readonly corners: MeshAttributeInterface = {
    size: 2,
    data: new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
  };

  private readonly array: WebGLVertexArrayObject | null;
  private readonly buffers: readonly (WebGLBuffer | null)[];
  private readonly vertexCount: number;
  private readonly instanceCount: number;

  constructor(
    private readonly gl: WebGL2RenderingContext,
    private readonly mode: number,
    attributes: readonly MeshAttributeInterface[],
    private readonly indices?: Uint16Array,
  ) {
    this.array = gl.createVertexArray();
    gl.bindVertexArray(this.array);
    this.buffers = attributes.map((attribute, location) => this.createBuffer(attribute, location));

    if (indices) {
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);
    }

    gl.bindVertexArray(null);

    const count = (isPerInstance: boolean): number => {
      const attribute = attributes.find((item) => !!item.isPerInstance === isPerInstance);
      return attribute ? attribute.data.length / attribute.size : 1;
    };
    this.vertexCount = count(false);
    this.instanceCount = count(true);
  }

  public update(attribute: number, data: Float32Array): void {
    this.gl.bindBuffer(this.gl.ARRAY_BUFFER, this.buffers[attribute]);
    this.gl.bufferSubData(this.gl.ARRAY_BUFFER, 0, data);
  }

  public draw(): void {
    const { gl } = this;
    gl.bindVertexArray(this.array);

    if (this.indices) {
      gl.drawElementsInstanced(this.mode, this.indices.length, gl.UNSIGNED_SHORT, 0, this.instanceCount);
    } else {
      gl.drawArraysInstanced(this.mode, 0, this.vertexCount, this.instanceCount);
    }
  }

  private createBuffer({ size, data, isPerInstance }: MeshAttributeInterface, location: number): WebGLBuffer | null {
    const { gl } = this;
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(location);
    gl.vertexAttribPointer(location, size, gl.FLOAT, false, 0, 0);
    gl.vertexAttribDivisor(location, isPerInstance ? 1 : 0);
    return buffer;
  }
}
