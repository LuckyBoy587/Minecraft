import { Utils } from './Utils.js';

export class Player {
    constructor(world, input) {
        this.world = world;
        this.input = input;
        
        this.x = 5.5;
        this.y = 5.0; // Start in air
        this.z = 5.5;
        
        this.yaw = 0;   // Horizontal rotation
        this.pitch = 0; // Vertical rotation
        
        this.speed = 4.0;
        this.sensitivity = 0.002;
        
        // Physics
        this.velocity = { x: 0, y: 0, z: 0 };
        this.gravity = 18.0;
        this.jumpForce = 8.0;
        this.grounded = false;

        
        this.radius = 0.3; // Player collision radius
        this.height = 1.8;
    }

    update(dt) {
        this.handleInput(dt);
        this.applyPhysics(dt);
    }

    handleInput(dt) {
        // Mouse Look
        const mouse = this.input.getMovement();
        this.yaw += mouse.x * this.sensitivity;
        this.pitch -= mouse.y * this.sensitivity;
        this.pitch = Utils.clamp(this.pitch, -Math.PI / 2 + 0.1, Math.PI / 2 - 0.1);


        // Movement
        const forward = this.input.isDown('KeyW') - this.input.isDown('KeyS');
        const right = this.input.isDown('KeyD') - this.input.isDown('KeyA');
        
        if (forward !== 0 || right !== 0) {
            const moveSpeed = this.speed;
            
            // Calculate direction vector based on yaw
            // Yaw 0 = Looking +Z ? No, usually +X or -Z depending on convention.
            // Let's assume standard math: 0 = +X, PI/2 = +Z
            // Actually, let's stick to:
            // cos(yaw) = x, sin(yaw) = z
            
            const dx = Math.cos(this.yaw) * forward - Math.sin(this.yaw) * right;
            const dz = Math.sin(this.yaw) * forward + Math.cos(this.yaw) * right;
            
            // Normalize if moving diagonally
            const len = Math.sqrt(dx*dx + dz*dz);
            if (len > 0) {
                this.velocity.x = (dx / len) * moveSpeed;
                this.velocity.z = (dz / len) * moveSpeed;
            }
        } else {
            this.velocity.x = 0;
            this.velocity.z = 0;
        }

        // Jump
        if (this.input.isDown('Space') && this.grounded) {
            this.velocity.y = this.jumpForce;
            this.grounded = false;
        }

        // Interaction
        if (this.input.isDown('MouseLeft')) {
            this.interact(0); // Break
            this.input.keys['MouseLeft'] = false; // Debounce manually for now
        }
        if (this.input.isDown('MouseRight')) {
            this.interact(1); // Place
            this.input.keys['MouseRight'] = false;
        }
    }

    interact(action) {
        // Raycast from camera
        const cosYaw = Math.cos(this.yaw);
        const sinYaw = Math.sin(this.yaw);
        const cosPitch = Math.cos(this.pitch);
        const sinPitch = Math.sin(this.pitch);

        const forward = { x: cosYaw * cosPitch, y: sinPitch, z: sinYaw * cosPitch };
        
        // Simple raycast for interaction
        const result = this.world.raycast(
            { x: this.x, y: this.y, z: this.z },
            forward,
            4 // Reach distance
        );

        if (result.hit) {
            if (action === 0) {
                // Break block
                this.world.setBlock(result.x, result.y, result.z, 0);
            } else {
                // Place block
                // Need to find the previous block position (the one before the hit)
                // A simple way is to backtrack along the ray a tiny bit?
                // Or use the "side" info from raycast.
                
                let px = result.x;
                let py = result.y;
                let pz = result.z;
                
                if (result.side === 0) px -= Math.sign(forward.x);
                if (result.side === 1) py -= Math.sign(forward.y);
                if (result.side === 2) pz -= Math.sign(forward.z);
                
                // Don't place inside player
                const dist = Math.sqrt((px + 0.5 - this.x)**2 + (py + 0.5 - this.y)**2 + (pz + 0.5 - this.z)**2);
                if (dist > 1.0) {
                     this.world.setBlock(px, py, pz, 3); // Place wood
                }
            }
        }
    }


    applyPhysics(dt) {
        // Gravity
        this.velocity.y -= this.gravity * dt;

        // Apply Velocity with Collision
        // X Axis
        if (this.checkCollision(this.x + this.velocity.x * dt, this.y, this.z)) {
            this.velocity.x = 0;
        } else {
            this.x += this.velocity.x * dt;
        }

        // Z Axis
        if (this.checkCollision(this.x, this.y, this.z + this.velocity.z * dt)) {
            this.velocity.z = 0;
        } else {
            this.z += this.velocity.z * dt;
        }

        // Y Axis
        if (this.checkCollision(this.x, this.y + this.velocity.y * dt, this.z)) {
            if (this.velocity.y < 0) {
                this.grounded = true;
            }
            this.velocity.y = 0;
            // Snap to block?
        } else {
            this.y += this.velocity.y * dt;
            this.grounded = false;
        }
        
        // Floor collision (simple)
        if (this.y < 0) {
            this.y = 0;
            this.velocity.y = 0;
            this.grounded = true;
        }
    }

    checkCollision(x, y, z) {
        // Check player bounding box against blocks
        // Simple point check for now, ideally should check corners
        // Player height is 1.8, eye level is at y. Feet are at y - 1.6?
        // Let's assume y is camera position (eye level).
        // Feet at y - 1.6
        
        const eyeY = Math.floor(y);
        const feetY = Math.floor(y - 1.5);
        const bx = Math.floor(x);
        const bz = Math.floor(z);

        // Check head
        if (this.world.getBlock(bx, eyeY, bz) > 0) return true;
        // Check feet
        if (this.world.getBlock(bx, feetY, bz) > 0) return true;
        
        return false;
    }
}
