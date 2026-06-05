import { Input } from './Input.js';
import { World } from './World.js';
import { Player } from './Player.js';
import { Renderer } from './Renderer.js';

export class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d', { alpha: false }); // Optimize for no transparency
        
        // Internal resolution (lower for performance, scaled up by CSS)
        this.width = 160;
        this.height = 120;
        this.canvas.width = this.width;
        this.canvas.height = this.height;

        this.lastTime = 0;
        this.accumulator = 0;
        this.tickRate = 1000 / 60; // 60 ticks per second

        this.input = new Input(this.canvas);
        this.world = new World();
        this.player = new Player(this.world, this.input);
        this.renderer = new Renderer(this.ctx, this.width, this.height, this.world, this.player);

        window.addEventListener('resize', () => this.onResize());
    }

    start() {
        this.lastTime = performance.now();
        requestAnimationFrame((t) => this.loop(t));
    }

    loop(timestamp) {
        const deltaTime = timestamp - this.lastTime;
        this.lastTime = timestamp;
        
        // Cap deltaTime to prevent spiral of death
        if (deltaTime > 100) {
             this.accumulator = 0; // Reset if lag is too high
        } else {
             this.accumulator += deltaTime;
        }

        while (this.accumulator >= this.tickRate) {
            this.update(this.tickRate / 1000);
            this.accumulator -= this.tickRate;
        }

        this.render();
        requestAnimationFrame((t) => this.loop(t));
    }

    update(dt) {
        this.player.update(dt);
    }

    render() {
        this.renderer.render();
    }

    onResize() {
        // Keep internal resolution fixed, CSS handles the scaling
    }
}
