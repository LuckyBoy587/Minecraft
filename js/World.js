export class World {
    constructor() {
        this.width = 32;
        this.height = 32;
        this.depth = 16; // Height of the world
        this.blocks = new Map(); // Key: "x,y,z", Value: type
        
        this.generate();
    }

    generate() {
        for (let x = 0; x < this.width; x++) {
            for (let z = 0; z < this.width; z++) { // Using z as the other horizontal axis like Minecraft (x, z are horizontal, y is vertical)
                // Simple flat terrain
                const groundHeight = 3;
                for (let y = 0; y < groundHeight; y++) {
                    this.setBlock(x, y, z, 1); // 1 = Dirt/Grass
                }
                
                // Random obstacles
                if (Math.random() < 0.05) {
                    this.setBlock(x, groundHeight, z, 2); // 2 = Stone
                }
            }
        }
        
        // Walls around the world
        for (let x = 0; x < this.width; x++) {
            for (let y = 0; y < 5; y++) {
                this.setBlock(x, y, 0, 3);
                this.setBlock(x, y, this.width - 1, 3);
            }
        }
        for (let z = 0; z < this.width; z++) {
            for (let y = 0; y < 5; y++) {
                this.setBlock(0, y, z, 3);
                this.setBlock(this.width - 1, y, z, 3);
            }
        }
    }

    setBlock(x, y, z, type) {
        if (type === 0) {
            this.blocks.delete(`${x},${y},${z}`);
        } else {
            this.blocks.set(`${x},${y},${z}`, type);
        }
    }

    getBlock(x, y, z) {
        // Out of bounds check
        if (x < 0 || x >= this.width || z < 0 || z >= this.width || y < 0 || y >= this.depth) {
            return 0;
        }
        return this.blocks.get(`${Math.floor(x)},${Math.floor(y)},${Math.floor(z)}`) || 0;
    }
    
    // Raycast helper for collision/rendering
    // Returns { hit: boolean, x, y, z, distance, side }
    raycast(origin, direction, maxDist) {
        // Basic DDA implementation
        let x = Math.floor(origin.x);
        let y = Math.floor(origin.y);
        let z = Math.floor(origin.z);

        const stepX = Math.sign(direction.x);
        const stepY = Math.sign(direction.y);
        const stepZ = Math.sign(direction.z);

        const tDeltaX = stepX !== 0 ? Math.abs(1 / direction.x) : Infinity;
        const tDeltaY = stepY !== 0 ? Math.abs(1 / direction.y) : Infinity;
        const tDeltaZ = stepZ !== 0 ? Math.abs(1 / direction.z) : Infinity;

        let tMaxX = stepX > 0 ? (x + 1 - origin.x) * tDeltaX : (origin.x - x) * tDeltaX;
        let tMaxY = stepY > 0 ? (y + 1 - origin.y) * tDeltaY : (origin.y - y) * tDeltaY;
        let tMaxZ = stepZ > 0 ? (z + 1 - origin.z) * tDeltaZ : (origin.z - z) * tDeltaZ;
        
        // Avoid NaNs
        if (isNaN(tMaxX)) tMaxX = Infinity;
        if (isNaN(tMaxY)) tMaxY = Infinity;
        if (isNaN(tMaxZ)) tMaxZ = Infinity;

        let dist = 0;
        let side = 0; // 0: x, 1: y, 2: z

        while (dist < maxDist) {
            if (tMaxX < tMaxY) {
                if (tMaxX < tMaxZ) {
                    x += stepX;
                    dist = tMaxX;
                    tMaxX += tDeltaX;
                    side = 0;
                } else {
                    z += stepZ;
                    dist = tMaxZ;
                    tMaxZ += tDeltaZ;
                    side = 2;
                }
            } else {
                if (tMaxY < tMaxZ) {
                    y += stepY;
                    dist = tMaxY;
                    tMaxY += tDeltaY;
                    side = 1;
                } else {
                    z += stepZ;
                    dist = tMaxZ;
                    tMaxZ += tDeltaZ;
                    side = 2;
                }
            }

            if (this.getBlock(x, y, z) > 0) {
                return { hit: true, x, y, z, distance: dist, side, type: this.getBlock(x, y, z) };
            }
        }

        return { hit: false };
    }
}
