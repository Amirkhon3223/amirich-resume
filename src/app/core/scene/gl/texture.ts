export class Texture {
  private readonly texture: WebGLTexture | null;

  constructor(
    private readonly gl: WebGL2RenderingContext,
    source: TexImageSource,
  ) {
    const anisotropy = gl.getExtension('EXT_texture_filter_anisotropic');
    this.texture = gl.createTexture();
    this.bind();
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
    gl.generateMipmap(gl.TEXTURE_2D);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    if (anisotropy) {
      gl.texParameterf(gl.TEXTURE_2D, anisotropy.TEXTURE_MAX_ANISOTROPY_EXT, 8);
    }
  }

  public bind(): void {
    this.gl.bindTexture(this.gl.TEXTURE_2D, this.texture);
  }

  public dispose(): void {
    this.gl.deleteTexture(this.texture);
  }
}
