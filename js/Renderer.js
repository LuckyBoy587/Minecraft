import { Utils } from './Utils.js';
import { Textures } from './Textures.js';

export class Renderer {
    constructor(ctx, width, height, world, player) {
        this.ctx = ctx;
        this.width = width;
        this.height = height;
        this.world = world;
        this.player = player;
        this.textures = new Textures();
        
        this.fov = Utils.degToRad(80);
        this.halfFov = this.fov / 2;
        this.numRays = width; // One ray per horizontal pixel column
        this.maxDistance = 20; // Max render distance
    }

    render() {
        // Clear screen
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(0, 0, this.width, this.height);

        const imageData = this.ctx.getImageData(0, 0, this.width, this.height);
        const data = imageData.data;

        // Precompute camera vectors
        const cosYaw = Math.cos(this.player.yaw);
        const sinYaw = Math.sin(this.player.yaw);
        const cosPitch = Math.cos(this.player.pitch);
        const sinPitch = Math.sin(this.player.pitch);

        // Camera plane vectors (for FOV)
        // Right vector
        // const planeX = -sinYaw; 
        // const planeZ = cosYaw;
        // Up vector (relative to camera pitch)
        // This is tricky. Let's use a simpler "screen plane" approach.
        
        // Screen center is at (player.x, player.y, player.z) + Forward * 1.0
        // We iterate screen pixels (u, v) from -1 to 1.
        
        const fovScale = Math.tan(this.halfFov);
        const aspectRatio = this.width / this.height;

        for (let y = 0; y < this.height; y++) {
            // Normalized device coordinates for y (-1 to 1)
            const ndcY = 1 - 2 * (y / this.height); 
            
            for (let x = 0; x < this.width; x++) {
                // Normalized device coordinates for x (-1 to 1)
                const ndcX = (2 * (x / this.width) - 1) * aspectRatio;

                // Ray Direction in Camera Space
                // Forward is Z+ in camera space? Let's say Forward is X+.
                // CamDir = (1, ndcY * fovScale, ndcX * fovScale) 
                // (Assuming X is forward, Y is up, Z is right)
                
                // Let's stick to world coordinates: Y is Up.
                // Forward vector: (cosYaw cosPitch, sinPitch, sinYaw cosPitch)
                // Right vector: (sinYaw, 0, -cosYaw)
                // Up vector: Cross(Right, Forward)
                
                // Let's compute the ray direction for this pixel.
                // We can rotate the base vector (1, ndcY * fovScale, ndcX * fovScale) by the player's rotation matrix.
                
                // Base vector (Camera space looking down +X)
                // x = 1
                // y = ndcY * fovScale
                // z = ndcX * fovScale
                
                // Rotate by Pitch (around Z axis? No, around Right axis)
                // Then rotate by Yaw (around Y axis)
                
                // 1. Pitch Rotation (around Z axis in camera space if Z is right)
                // ry = y * cosPitch - x * sinPitch
                // rx = x * cosPitch + y * sinPitch
                // rz = z
                
                // Wait, standard FPS camera:
                // Pitch rotates around local X axis? No.
                // Let's build the basis vectors.
                
                const forward = { x: cosYaw * cosPitch, y: sinPitch, z: sinYaw * cosPitch };
                const right = { x: -sinYaw, y: 0, z: cosYaw }; // Flat right vector
                // Recalculate true up vector
                const up = {
                    x: right.y * forward.z - right.z * forward.y,
                    y: right.z * forward.x - right.x * forward.z,
                    z: right.x * forward.y - right.y * forward.x
                };
                
                // Ray Dir = Forward + Right * ndcX * fovScale + Up * ndcY * fovScale
                const rayDir = {
                    x: forward.x + right.x * ndcX * fovScale + up.x * ndcY * fovScale,
                    y: forward.y + right.y * ndcX * fovScale + up.y * ndcY * fovScale,
                    z: forward.z + right.z * ndcX * fovScale + up.z * ndcY * fovScale
                };
                
                // Normalize? Not strictly necessary for DDA but good for lighting
                // DDA requires unit steps? No, it handles non-unit.
                
                const result = this.world.raycast(this.player, rayDir, this.maxDistance);
                
                const index = (x + y * this.width) * 4;
                
                if (result.hit) {
                    // Texture Mapping
                    let u = 0;
                    let v = 0;
                    
                    // Calculate hit position relative to block
                    // We need exact hit position. 
                    // World.raycast returns x,y,z (integer block coords) and distance.
                    // We need the exact intersection point.
                    // Ray Origin + Ray Dir * Distance
                    
                    // Wait, my raycast returns integer x,y,z. I need exact hit point for UVs.
                    // Let's re-calculate exact hit point.
                    const hitX = this.player.x + rayDir.x * result.distance;
                    const hitY = this.player.y + rayDir.y * result.distance;
                    const hitZ = this.player.z + rayDir.z * result.distance;
                    
                    if (result.side === 0) { // X-face
                        u = hitZ - Math.floor(hitZ);
                        v = 1 - (hitY - Math.floor(hitY)); // Flip V
                    } else if (result.side === 1) { // Y-face (Top/Bottom)
                        u = hitX - Math.floor(hitX);
                        v = hitZ - Math.floor(hitZ);
                    } else { // Z-face
                        u = hitX - Math.floor(hitX);
                        v = 1 - (hitY - Math.floor(hitY));
                    }
                    
                    // Select texture ID
                    let texParams = result.type;
                    if (result.type === 1 && result.side === 1) texParams = 4; // Grass Top
                    
                    const texColor = this.textures.getPixel(texParams, u, v);
                    
                    // Lighting
                    let light = 1.0;
                    if (result.side === 0) light = 0.8;
                    if (result.side === 2) light = 0.6;
                    
                    // Fog
                    const fogFactor = 1 - Math.min(result.distance / this.maxDistance, 1);
                    
                    data[index] = texColor[0] * light * fogFactor;
                    data[index + 1] = texColor[1] * light * fogFactor;
                    data[index + 2] = texColor[2] * light * fogFactor;
                    data[index + 3] = 255;
                } else {
                    // Sky color
                    // Gradient based on Y
                    const skyBlue = [135, 206, 235];
                    data[index] = skyBlue[0];
                    data[index + 1] = skyBlue[1];
                    data[index + 2] = skyBlue[2];
                    data[index + 3] = 255;
                }
            }
        }
        
        this.ctx.putImageData(imageData, 0, 0);
    }
}
