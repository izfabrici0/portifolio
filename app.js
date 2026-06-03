/* ========================================
   PORTFOLIO - ARQUITETURA IMERSIVA (GSAP Observer)
   ======================================== */

(function () {
    'use strict';

    // ========================================
    // SAFEFUARD: Check Dependencies
    // ========================================
    if (typeof THREE === 'undefined' || typeof gsap === 'undefined' || typeof Observer === 'undefined') {
        console.error("Bibliotecas essenciais não carregadas. Verifique sua conexão/adblocker.");
        document.body.innerHTML = "<h1 style='color:white; text-align:center; margin-top:20vh;'>As bibliotecas 3D foram bloqueadas pelo navegador. Desative o AdBlocker para ver a experiência completa.</h1>";
        return;
    }

    gsap.registerPlugin(Observer);

    // ========================================
    // THREE.JS SCENE SETUP
    // ========================================
    const canvas = document.getElementById('three-canvas');
    const scene = new THREE.Scene();
    
    // Câmera no centro do eixo X,Y, inicia em Z = 10
    const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 2000);
    camera.position.set(0, 0, 10);

    const renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

    // --- Particles System (Starfield / Hyperspace effect) ---
    const particleCount = 4000;
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);

    const color1 = new THREE.Color(0x6366f1); // Indigo
    const color2 = new THREE.Color(0x06b6d4); // Cyan

    for (let i = 0; i < particleCount; i++) {
        const i3 = i * 3;
        // Distribuição cilíndrica profunda ao longo do eixo Z
        const radius = Math.random() * 20 + 2; 
        const theta = Math.random() * Math.PI * 2;
        
        positions[i3] = Math.cos(theta) * radius;     // x
        positions[i3 + 1] = Math.sin(theta) * radius; // y
        positions[i3 + 2] = (Math.random() - 0.5) * 100; // z (Profundidade enorme)

        // Mix colors
        const mixedColor = color1.clone().lerp(color2, Math.random());
        colors[i3] = mixedColor.r;
        colors[i3+1] = mixedColor.g;
        colors[i3+2] = mixedColor.b;
    }

    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const material = new THREE.PointsMaterial({
        size: 0.05,
        vertexColors: true,
        transparent: true,
        opacity: 0.8,
        blending: THREE.AdditiveBlending
    });

    const particles = new THREE.Points(geometry, material);
    scene.add(particles);

    // --- Floating Abstract Geometries ---
    const shapes = [];
    const shapeConfigs = [
        { geo: new THREE.IcosahedronGeometry(1.5, 1), pos: [-5, 2, 5], rotSpeed: 0.002 },
        { geo: new THREE.OctahedronGeometry(1.2, 0), pos: [6, -3, 0], rotSpeed: 0.004 },
        { geo: new THREE.TorusKnotGeometry(0.8, 0.2, 64, 8), pos: [-4, -4, -10], rotSpeed: 0.003 },
        { geo: new THREE.TetrahedronGeometry(1.5, 0), pos: [5, 4, -20], rotSpeed: 0.005 },
    ];

    shapeConfigs.forEach(config => {
        const mat = new THREE.MeshBasicMaterial({ color: 0x8b5cf6, wireframe: true, transparent: true, opacity: 0.15 });
        const mesh = new THREE.Mesh(config.geo, mat);
        mesh.position.set(...config.pos);
        mesh.userData = { rotSpeed: config.rotSpeed };
        scene.add(mesh);
        shapes.push(mesh);
    });

    // --- Mouse Move Parallax ---
    let mouseX = 0;
    let mouseY = 0;
    let targetX = 0;
    let targetY = 0;

    document.addEventListener('mousemove', (e) => {
        targetX = (e.clientX / window.innerWidth) * 2 - 1;
        targetY = -(e.clientY / window.innerHeight) * 2 + 1;
    });

    // --- Render Loop ---
    const clock = new THREE.Clock();
    function animate3D() {
        requestAnimationFrame(animate3D);
        const time = clock.getElapsedTime();

        // Parallax Câmera
        mouseX += (targetX - mouseX) * 0.05;
        mouseY += (targetY - mouseY) * 0.05;
        
        // A câmera base é alterada pelo GSAP na transição. O mouse adiciona um balanço sutil
        camera.rotation.y = mouseX * -0.1;
        camera.rotation.x = mouseY * 0.1;

        // Rotacionar partículas lentamente
        particles.rotation.z = time * 0.02;

        // Rotacionar formas
        shapes.forEach(shape => {
            shape.rotation.x += shape.userData.rotSpeed;
            shape.rotation.y += shape.userData.rotSpeed * 1.2;
        });

        renderer.render(scene, camera);
    }
    animate3D();

    window.addEventListener('resize', () => {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    });


    // ========================================
    // GSAP OBSERVER SCENE LOGIC
    // ========================================
    const scenes = document.querySelectorAll('.scene');
    const navDots = document.querySelectorAll('.nav-dot');
    let currentIndex = 0;
    let isAnimating = false;

    // Estado inicial: Ocultar todas as cenas e preparar elementos para animação
    gsap.set(scenes, { autoAlpha: 0, zIndex: 1 });
    gsap.set(scenes[0], { autoAlpha: 1, zIndex: 10 }); // Mostrar a primeira

    // Posições da Câmera 3D para cada cena (criando a viagem de profundidade)
    const cameraZPositions = [10, 0, -15, -30, -45, -60];

    function goToScene(targetIndex, direction) {
        if (isAnimating) return;
        if (targetIndex < 0 || targetIndex >= scenes.length || targetIndex === currentIndex) return;

        isAnimating = true;

        const currentScene = scenes[currentIndex];
        const nextScene = scenes[targetIndex];
        const currentElems = currentScene.querySelectorAll('.anim-elem');
        const nextElems = nextScene.querySelectorAll('.anim-elem');

        // Atualizar Dots
        navDots.forEach(dot => dot.classList.remove('active'));
        navDots[targetIndex].classList.add('active');

        // Atualizar Status do HUD
        const statuses = [
            "Iniciando Jornada", 
            "Analisando Perfil", 
            "Carregando Arsenal", 
            "Mapeando Trajetória", 
            "Verificando Base de Conhecimento", 
            "Abrindo Canais de Comunicação"
        ];
        document.querySelector('.status-indicator').innerHTML = `Sistema Online // ${statuses[targetIndex]}`;

        // Timeline da Transição
        const tl = gsap.timeline({
            onComplete: () => {
                isAnimating = false;
                gsap.set(currentScene, { zIndex: 1, autoAlpha: 0 }); // Garantir que está oculto e pra trás
            }
        });

        // 1. Esconder cena atual (Anima os elementos para fora)
        if (currentElems.length > 0) {
            tl.to(currentElems, {
                y: direction === 1 ? -50 : 50,
                opacity: 0,
                scale: 0.95,
                duration: 0.4,
                stagger: 0.05,
                ease: "power2.in"
            }, 0);
        }

        // Desaparecer completamente o container da cena atual
        tl.to(currentScene, { autoAlpha: 0, duration: 0.4 }, 0.2);

        // 2. Movimentar a Câmera 3D
        tl.to(camera.position, {
            z: cameraZPositions[targetIndex],
            duration: 1.5,
            ease: "power3.inOut"
        }, 0);

        // Warp speed nas partículas
        tl.to(material, { size: 0.15, duration: 0.7, yoyo: true, repeat: 1, ease: "power2.inOut" }, 0);

        // 3. Revelar nova cena (só aparece depois que a outra sumiu)
        gsap.set(nextScene, { zIndex: 10 });
        tl.to(nextScene, { autoAlpha: 1, duration: 0.4 }, 0.6);
        
        // Posicionar elementos da nova cena
        if (nextElems.length > 0) {
            gsap.set(nextElems, { 
                y: direction === 1 ? 50 : -50, 
                opacity: 0, 
                scale: 1.05 
            });

            tl.to(nextElems, {
                y: 0,
                opacity: 1,
                scale: 1,
                duration: 0.8,
                stagger: 0.08,
                ease: "back.out(1.2)"
            }, 0.8);
        }

        currentIndex = targetIndex;
    }

    // --- Iniciar o Observer ---
    Observer.create({
        type: "wheel,touch,pointer",
        wheelSpeed: -1,
        tolerance: 30,
        preventDefault: true,
        onUp: () => goToScene(currentIndex + 1, 1),
        onDown: () => goToScene(currentIndex - 1, -1)
    });

    // --- Navegação via teclado ---
    window.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'PageDown') goToScene(currentIndex + 1, 1);
        if (e.key === 'ArrowUp' || e.key === 'PageUp') goToScene(currentIndex - 1, -1);
    });

    // --- Navegação pelos Dots Laterais ---
    navDots.forEach(dot => {
        dot.addEventListener('click', () => {
            const index = parseInt(dot.getAttribute('data-index'));
            if (index !== currentIndex && !isAnimating) {
                goToScene(index, index > currentIndex ? 1 : -1);
            }
        });
    });

    // --- Entrada Inicial da Cena 0 ---
    const initialElems = scenes[0].querySelectorAll('.anim-elem');
    gsap.from(initialElems, {
        y: 40,
        opacity: 0,
        duration: 1,
        stagger: 0.15,
        ease: "power3.out",
        delay: 0.5
    });

})();
