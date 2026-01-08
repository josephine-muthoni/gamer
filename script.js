// script.js
class ProceduralEmotionPuzzle {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.resizeCanvas();
        window.addEventListener('resize', () => this.resizeCanvas());

        this.particles = [];
        this.emotionClusters = [];
        this.currentEmotion = 'neutral';
        this.narrativeHistory = ['Begin sculpting emotions with your gestures...'];
        this.gestures = { paths: [] };

        this.isDrawing = false;
        this.lastMousePos = { x: 0, y: 0 };

        this.initEventListeners();
        this.animate();
    }

    resizeCanvas() {
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
    }

    initEventListeners() {
        this.canvas.addEventListener('mousedown', (e) => this.startGesture(e));
        this.canvas.addEventListener('mousemove', (e) => this.updateGesture(e));
        this.canvas.addEventListener('mouseup', () => this.endGesture());
        this.canvas.addEventListener('mouseout', () => this.endGesture());

        document.getElementById('resetBtn').addEventListener('click', () => this.reset());
    }

    startGesture(e) {
        this.isDrawing = true;
        this.gestures.paths.push({ points: [], startTime: Date.now() });
        this.updateGesture(e);
    }

    updateGesture(e) {
        if (!this.isDrawing) return;
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        const now = Date.now();

        const currentPath = this.gestures.paths[this.gestures.paths.length - 1];
        currentPath.points.push({ x, y, time: now });

        // Fluidity: distance and speed
        if (currentPath.points.length > 1) {
            const prev = currentPath.points[currentPath.points.length - 2];
            const dist = Math.hypot(x - prev.x, y - prev.y);
            const speed = dist / (now - prev.time);
            this.addParticle(x, y, speed, dist);
        }

        this.lastMousePos = { x, y };
    }

    endGesture() {
        if (this.isDrawing) {
            this.clusterParticles();
            this.updateEmotion();
            this.generateNarrative();
            this.isDrawing = false;
        }
    }

    addParticle(x, y, speed, fluidity) {
        const hue = (Date.now() * 0.01) % 360;
        this.particles.push({
            x, y,
            vx: (Math.random() - 0.5) * speed * 2,
            vy: (Math.random() - 0.5) * speed * 2,
            life: 1,
            decay: 0.98 - fluidity * 0.01,
            size: fluidity * 3,
            hue,
            sat: 80 + fluidity * 20,
            trail: []
        });
    }

    clusterParticles() {
        if (this.particles.length < 10) return;

        // Simple k-means like clustering (k=4 emotions)
        const k = 4;
        const clusters = [];
        for (let i = 0; i < k; i++) {
            clusters.push({
                center: { x: Math.random() * this.canvas.width, y: Math.random() * this.canvas.height },
                points: [],
                avgSpeed: 0,
                count: 0
            });
        }

        // Assign particles to nearest cluster
        this.particles.forEach(p => {
            let minDist = Infinity;
            let nearest = 0;
            clusters.forEach((c, i) => {
                const dist = Math.hypot(p.x - c.center.x, p.y - c.center.y);
                if (dist < minDist) {
                    minDist = dist;
                    nearest = i;
                }
            });
            clusters[nearest].points.push(p);
            clusters[nearest].count++;
        });

        this.emotionClusters = clusters.map(c => ({
            size: c.count,
            density: c.points.length > 0 ? c.points.reduce((sum, p) => sum + p.size, 0) / c.points.length : 0,
            dominantHue: c.points.length > 0 ? c.points[0].hue : 0
        }));
    }

    updateEmotion() {
        const mainCluster = this.emotionClusters.reduce((max, c) => c.size > max.size ? c : max);
        let emotion = 'neutral';

        if (mainCluster.size > 20) {
            if (mainCluster.density > 5) {
                emotion = 'rage';
            } else if (mainCluster.density < 2) {
                emotion = 'joy';
            } else {
                emotion = 'sorrow';
            }
        }

        this.currentEmotion = emotion;
        document.getElementById('emotionDisplay').textContent = `Emotion: ${emotion.toUpperCase()}`;
        document.getElementById('emotionDisplay').style.color = this.getEmotionColor(emotion);
    }

    getEmotionColor(emotion) {
        const colors = {
            joy: '#FFD700',
            rage: '#FF4500',
            sorrow: '#4169E1',
            neutral: '#FFFFFF'
        };
        return colors[emotion] || '#FFFFFF';
    }

    generateNarrative() {
        const emotions = this.emotionClusters.map(c => {
            if (c.size > 10) {
                return c.density > 5 ? 'rage' : c.density < 2 ? 'joy' : 'sorrow';
            }
            return 'neutral';
        });

        const storyBits = {
            joy: ['A spark of happiness ignites.', 'Laughter echoes through the void.'],
            rage: ['Fury boils from the depths.', 'Chaos erupts in flames.'],
            sorrow: ['Tears carve rivers of blue.', 'Melancholy whispers secrets.']
        };

        const bit = storyBits[this.currentEmotion][Math.floor(Math.random() * 2)];
        this.narrativeHistory.unshift(bit);
        if (this.narrativeHistory.length > 5) this.narrativeHistory.pop();

        document.getElementById('narrative').textContent = this.narrativeHistory.slice(0, 3).join(' ');
    }

    updateParticles() {
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vx *= 0.98;
            p.vy *= 0.98;
            p.life *= p.decay;
            p.size *= 0.99;

            // Trail
            p.trail.push({ x: p.x, y: p.y });
            if (p.trail.length > 10) p.trail.shift();

            if (p.life < 0.01 || p.size < 0.1) {
                this.particles.splice(i, 1);
                continue;
            }
        }
    }

    render() {
        this.ctx.fillStyle = 'rgba(12, 12, 36, 0.1)';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        // Render trails
        this.particles.forEach(p => {
            p.trail.forEach((point, j) => {
                const alpha = (j / p.trail.length) * p.life * 0.5;
                this.ctx.strokeStyle = `hsla(${p.hue}, ${p.sat}%, 50%, ${alpha})`;
                this.ctx.lineWidth = p.size * (j / p.trail.length);
                this.ctx.beginPath();
                this.ctx.moveTo(point.x, point.y);
                if (j < p.trail.length - 1) {
                    this.ctx.lineTo(p.trail[j + 1].x, p.trail[j + 1].y);
                }
                this.ctx.stroke();
            });
        });

        // Render particles
        this.particles.forEach(p => {
            this.ctx.save();
            this.ctx.translate(p.x, p.y);
            this.ctx.globalAlpha = p.life;
            this.ctx.fillStyle = `hsl(${p.hue}, ${p.sat}%, 60%)`;
            this.ctx.shadowColor = `hsl(${p.hue}, ${p.sat}%, 80%)`;
            this.ctx.shadowBlur = p.size * 2;
            this.ctx.beginPath();
            this.ctx.arc(0, 0, p.size, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.restore();
        });

        // Render clusters
        this.emotionClusters.forEach((cluster, i) => {
            if (cluster.size > 0) {
                this.ctx.strokeStyle = `hsla(${cluster.dominantHue}, 70%, 60%, 0.3)`;
                this.ctx.lineWidth = 3;
                this.ctx.beginPath();
                this.ctx.arc(this.canvas.width / 2 + (i - 1.5) * 100, this.canvas.height / 2, cluster.size * 2, 0, Math.PI * 2);
                this.ctx.stroke();
            }
        });
    }

    animate() {
        this.updateParticles();
        this.render();
        requestAnimationFrame(() => this.animate());
    }

    reset() {
        this.particles = [];
        this.emotionClusters = [];
        this.gestures = { paths: [] };
        this.currentEmotion = 'neutral';
        this.narrativeHistory = ['The canvas clears. Sculpt anew.'];
        document.getElementById('emotionDisplay').textContent = 'Emotion: NEUTRAL';
        document.getElementById('emotionDisplay').style.color = '#FFFFFF';
        document.getElementById('narrative').textContent = this.narrativeHistory[0];
    }
}

// Initialize game
new ProceduralEmotionPuzzle();
