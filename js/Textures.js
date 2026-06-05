export class Textures {
    constructor() {
        this.textureSize = 16;
        this.textures = {}; // id -> Uint8ClampedArray (r,g,b,a, r,g,b,a...)
        this.generateTextures();
    }

    generateTextures() {
        // 1: Dirt/Grass Side
        this.textures[1] = this.createNoiseTexture(100, 60, 30); // Brownish
        // Add grass top strip
        for(let x=0; x<16; x++) {
            for(let y=0; y<4; y++) {
                const idx = (x + y * 16) * 4;
                this.textures[1][idx] = 34;
                this.textures[1][idx+1] = 139;
                this.textures[1][idx+2] = 34;
            }
        }

        // 2: Stone
        this.textures[2] = this.createNoiseTexture(128, 128, 128);

        // 3: Wood
        this.textures[3] = this.createWoodTexture();
        
        // 4: Grass Top
        this.textures[4] = this.createNoiseTexture(34, 139, 34);
    }

    createNoiseTexture(r, g, b) {
        const data = new Uint8ClampedArray(16 * 16 * 4);
        for (let i = 0; i < 16 * 16; i++) {
            const noise = (Math.random() - 0.5) * 20;
            data[i * 4] = Math.max(0, Math.min(255, r + noise));
            data[i * 4 + 1] = Math.max(0, Math.min(255, g + noise));
            data[i * 4 + 2] = Math.max(0, Math.min(255, b + noise));
            data[i * 4 + 3] = 255;
        }
        return data;
    }
    
    createWoodTexture() {
         const data = new Uint8ClampedArray(16 * 16 * 4);
         for (let i = 0; i < 16 * 16; i++) {
            const noise = (Math.random() - 0.5) * 10;
            // Vertical streaks
            const x = i % 16;
            const streak = Math.sin(x) * 20;
            
            data[i * 4] = Math.max(0, Math.min(255, 139 + noise + streak));
            data[i * 4 + 1] = Math.max(0, Math.min(255, 69 + noise + streak));
            data[i * 4 + 2] = Math.max(0, Math.min(255, 19 + noise + streak));
            data[i * 4 + 3] = 255;
        }
        return data;
    }

    getPixel(id, u, v) {
        // u, v are 0..1
        const tx = Math.floor(u * this.textureSize) % this.textureSize;
        const ty = Math.floor(v * this.textureSize) % this.textureSize;
        const idx = (tx + ty * this.textureSize) * 4;
        const tex = this.textures[id] || this.textures[1];
        return [tex[idx], tex[idx+1], tex[idx+2]];
    }
}
