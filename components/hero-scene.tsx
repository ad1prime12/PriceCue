"use client";

import { useEffect, useRef } from "react";

export function HeroScene() {
  const host = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!host.current) return;
    const target: HTMLDivElement = host.current;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let dispose = () => {};
    let generation = 0;

    function start() {
      const current = ++generation;
      dispose();
      if (motion.matches) return;
      import("three").then(THREE => {
        if (generation !== current) return;
        let renderer;
        try { renderer = new THREE.WebGLRenderer({alpha:true,antialias:window.innerWidth > 650}); }
        catch { return; }
        const scene = new THREE.Scene();
        const camera = new THREE.OrthographicCamera(-5,5,3.5,-3.5,.1,100);
        camera.position.set(7,5.4,14);
        camera.lookAt(0,1.2,0);
        scene.add(new THREE.HemisphereLight(0xf4eeff,0x463098,2.1));
        const light = new THREE.DirectionalLight(0xffffff,2.5);
        light.position.set(-4,7,6);
        scene.add(light);
        const geometry = new THREE.BoxGeometry(1,1,1.28);
        const heights = [1.05,1.8,2.45,3.35,2.9,3.95];
        const colors = [0xcabbff,0xb49aff,0x8f70ff,0x5939d6,0x9071ff,0xb5a0fb];
        const bars = heights.map((height,i) => {
          const material = new THREE.MeshStandardMaterial({color:colors[i], roughness:.33});
          const bar = new THREE.Mesh(geometry,material);
          bar.position.set((i-2.5)*1.24,height/2,0);
          bar.scale.y = height;
          scene.add(bar);
          return bar;
        });
        target.append(renderer.domElement);
        let quality = Math.min(window.devicePixelRatio || 1, window.innerWidth < 650 ? 1 : 1.65);
        let rendered = false;
        function resize() {
          const width = target.clientWidth;
          const height = target.clientHeight;
          if (!width || !height) return;
          const halfHeight = Math.max(3.1,4.3 * height / width);
          camera.left = -halfHeight * width / height;
          camera.right = -camera.left;
          camera.top = halfHeight;
          camera.bottom = -halfHeight;
          camera.updateProjectionMatrix();
          renderer!.setPixelRatio(quality);
          renderer!.setSize(width,height);
        }
        const sizes = new ResizeObserver(resize);
        sizes.observe(target);
        let frame = 0;
        let previous = 0;
        let elapsed = 0;
        let slow = 0;
        let visible = false;
        function loop(now:number) {
          const delta = previous ? now - previous : 16;
          previous = now;
          elapsed += Math.min(delta,48)/1000;
          slow = delta > 28 ? slow + 1 : Math.max(0,slow-1);
          if (slow > 28 && quality > .85) { quality = .85; resize(); slow = 0; }
          bars.forEach((bar,i) => {
            const stagger = Math.min(1,Math.max(0,(elapsed-i*.095)/.85));
            const height = heights[i] * (.42+.58*(1-(1-stagger)**3)) + Math.sin(elapsed*1.2+i*.7)*.12;
            bar.scale.y = height;
            bar.position.y = height/2;
          });
          renderer!.render(scene,camera);
          if (!rendered) { target.dataset.rendered = "true"; rendered = true; }
          frame = requestAnimationFrame(loop);
        }
        function sync() {
          cancelAnimationFrame(frame);
          previous = 0;
          if (visible && !document.hidden) frame = requestAnimationFrame(loop);
        }
        const observer = new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync();});
        observer.observe(target);
        document.addEventListener("visibilitychange",sync);
        function contextLost() { dispose(); }
        renderer.domElement.addEventListener("webglcontextlost",contextLost);
        resize();
        dispose = () => {
          observer.disconnect(); sizes.disconnect(); cancelAnimationFrame(frame);
          document.removeEventListener("visibilitychange",sync);
          renderer!.domElement.removeEventListener("webglcontextlost",contextLost);
          geometry.dispose(); bars.forEach(bar=>bar.material.dispose());
          renderer!.dispose(); renderer!.domElement.remove(); delete target.dataset.rendered;
        };
      }).catch(()=>{});
    }
    const activation = new IntersectionObserver(([entry])=>{if(entry.isIntersecting){activation.disconnect();start();motion.addEventListener("change",start);}});
    activation.observe(target);
    return () => { generation++; activation.disconnect();motion.removeEventListener("change",start);dispose(); };
  },[]);
  return <div className="scene" aria-hidden="true" ref={host}>
    <div className="scene-fallback">{[31,46,63,82,71,96].map((height,i)=><i key={height} style={{height:`${height}%`,opacity:.5+i*.1}}/>)}</div>
  </div>;
}
