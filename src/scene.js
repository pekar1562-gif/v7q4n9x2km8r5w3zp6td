import * as T from 'three'
import { makeEnvelope } from './envelope.js'
import { palette, scene, $ } from './settings.js'

function heartCloud() {
  const shape = [],
    start = [],
    sizes = []
  for (let i = 0; i < scene.heart; i++) {
    const t = Math.random() * Math.PI * 2
    const a = Math.asin(2 * Math.random() - 1)
    const r = Math.cos(a) ** 0.65 * (Math.random() < 0.68 ? 1 : Math.random() ** 0.33)
    const x = Math.sin(t) ** 3
    const y = (13 * Math.cos(t) - 5 * Math.cos(t * 2) - 2 * Math.cos(t * 3) - Math.cos(t * 4) + 2) / 16
    shape.push(x * r, y * r, Math.sin(a) * 0.45 * (1 - Math.max(0, -y) * 0.8))
    start.push((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8, Math.random() * 3)
    sizes.push(Math.random())
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(shape, 3))
  geo.setAttribute('scatter', new T.Float32BufferAttribute(start, 3))
  geo.setAttribute('seed', new T.Float32BufferAttribute(sizes, 1))
  const mat = new T.ShaderMaterial({
    uniforms: { progress: { value: 0 }, time: { value: 0 }, scale: { value: 1 } },
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      attribute vec3 scatter;
      attribute float seed;
      uniform float progress, time, scale;
      varying float shine;
      void main(){
        float p=smoothstep(seed*.28, .72+seed*.28,progress);
        vec3 pos=mix(scatter,position,p);
        pos+=.009*vec3(sin(time+seed*80.),cos(time*1.3+seed*90.),0.);
        vec4 mv=modelViewMatrix*vec4(pos,1.);
        gl_Position=projectionMatrix*mv;
        shine=(.65+.35*sin(time*2.+seed*251.))*(.64+.35*position.z)*progress;
        gl_PointSize=(2.+seed*seed*7.)*scale*4./-mv.z;
      }`,
    fragmentShader: `
      varying float shine;
      void main(){
        float dist=length(gl_PointCoord-.5)*2.;
        float f=pow(max(0.,1.-dist),2.);
        gl_FragColor=vec4(1.,.61+.28*f,.18+.57*f,f*shine*2.35);
      }`,
  })
  const cloud = new T.Points(geo, mat)
  cloud.frustumCulled = false
  return cloud
}

export async function makeStage(state) {
  const canvas = $('#stage')
  const context = canvas.getContext('webgl2', { alpha: true, antialias: true })
  if (!context) throw Error('WebGL2')
  const renderer = new T.WebGLRenderer({ canvas, context, alpha: true, antialias: true })
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const world = new T.Scene()
  const camera = new T.PerspectiveCamera(scene.fov, 1, 0.1, 80)
  const { body, seal, hinge, letter } = await makeEnvelope()
  const cloud = heartCloud()
  world.add(body, cloud)
  const key = new T.DirectionalLight(0xfff4e0, scene.lighting.key)
  key.position.set(-3.2, 5, 6)
  key.castShadow = true
  Object.assign(key.shadow.camera, {
    left: -3.6,
    right: 3.6,
    top: 4.5,
    bottom: -4.5,
    near: 0.1,
    far: 16,
  })
  key.shadow.mapSize.set(1024, 1024)
  key.shadow.intensity = 0.57
  key.shadow.radius = 4
  key.shadow.normalBias = 0.005
  key.shadow.bias = -0.00015
  const fill = new T.DirectionalLight(0xd0e0ff, scene.lighting.fill)
  fill.position.set(5, 1, 3)
  const flash = new T.PointLight(0xffc460, 0, 4)
  flash.position.set(0, 0.65, 0.44)
  body.add(flash)
  world.add(key, fill, new T.HemisphereLight(0xfffaf3, palette.moon, scene.lighting.ambient))
  let w, h, unit, cardWidth, distance
  function resize(dpr) {
    w = innerWidth
    h = innerHeight
    unit = $('.hit').offsetWidth / 4
    cardWidth = $('.greeting-card').offsetWidth
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    distance = h / (unit * 2 * Math.tan((scene.fov * Math.PI) / 360))
    renderer.setPixelRatio(dpr)
    renderer.setSize(w, h, false)
    cloud.material.uniforms.scale.value = dpr
  }
  function draw(time, pointer, offset) {
    const { zoom, tilt, release, fold, raise, arrival, flare, heart } = state
    body.visible = offset < 1 && heart === 0
    cloud.visible = heart > 0
    if (cloud.visible) {
      camera.position.set(0, 0, 4)
      const width = Math.min(w * 0.71, h * 0.405, 420)
      const size = (width * 4 * Math.tan((scene.fov * Math.PI) / 360)) / h
      cloud.scale.setScalar(size * (1 + 0.029 * Math.sin(3.35 * time)))
      cloud.rotation.set(
        0.05 * Math.cos(time * 0.7) + pointer.y * 0.15,
        0.28 * Math.sin(time * 0.7) + pointer.x * 0.28,
        -0.04,
      )
      cloud.material.uniforms.time.value = time
      cloud.material.uniforms.progress.value = heart
    } else if (body.visible) {
      const idle = 1 - tilt
      camera.position.set(0, 0, distance * (1 - 0.12 * zoom))
      body.rotation.set(
        idle * (-0.075 + pointer.y * 0.105) + 0.16 * tilt * (1 - raise),
        idle * (0.09 + 0.046 * Math.sin(time * 0.8) + pointer.x * 0.14) - 0.28 * tilt * (1 - raise),
        idle * (0.058 + 0.014 * Math.sin(time * 0.9)) - 0.056 * tilt * (1 - raise),
      )
      const startY = (-0.047 * h) / unit
      const endY = (-h / unit) * 0.54 - 2.7
      body.position.y =
        idle * (startY + 0.056 * Math.sin(time * 1.35)) - 0.42 * tilt - 1.1 * fold - raise * 0.25
      body.position.y = T.MathUtils.lerp(body.position.y, endY, arrival)
      seal.visible = release < 1
      seal.position.set(0.56 * release, -0.076 - 0.98 * release, 0.186 + release * 1.76)
      seal.rotation.set(-1.1 * release, 0.86 * release, -0.44 * release)
      seal.scale.setScalar(1 - release ** 3)
      seal.material.emissiveIntensity = flare * 0.75
      flash.position.y = -0.06 + fold * 1.1
      flash.intensity = flare * 0.6
      hinge.rotation.x = -fold * (Math.PI + 0.09)
      hinge.position.z = 0.15 - 0.22 * Math.min(1, fold * 2)
      // The card clears the pocket before moving towards the viewer.
      letter.position.z = -0.018 + arrival * 1.05
      letter.position.y = 2.36 * raise + arrival * (-endY - 2.36) - ((offset * h) / unit) * 0.52
      letter.rotation.y = -0.12 * Math.sin(arrival * Math.PI)
      const target = ((cardWidth / (4 * unit)) * (distance - 1.06)) / distance
      const scale = T.MathUtils.lerp(0.93, target, arrival)
      letter.scale.set(scale, (scale * 4) / (scene.cardAspect * 2.36), 1)
      for (const part of body.children) if (part !== seal) part.visible = arrival < 1 || part === letter
    }
    renderer.render(world, camera)
  }
  function dispose() {
    const resources = new Set()
    world.traverse((obj) => {
      if (!obj.geometry) return
      resources.add(obj.geometry)
      resources.add(obj.material)
      for (const map of [obj.material.map, obj.material.envMap]) if (map) resources.add(map)
    })
    for (const item of resources) item.dispose()
    key.shadow.dispose()
    renderer.dispose()
  }
  return { resize, draw, dispose }
}
