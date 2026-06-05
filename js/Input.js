export class Input {
    constructor(canvas) {
        this.canvas = canvas;
        this.keys = {};
        this.mouseX = 0;
        this.mouseY = 0;
        this.movementX = 0;
        this.movementY = 0;
        this.locked = false;

        document.addEventListener('keydown', (e) => this.onKeyDown(e));
        document.addEventListener('keyup', (e) => this.onKeyUp(e));
        document.addEventListener('mousemove', (e) => this.onMouseMove(e));
        document.addEventListener('pointerlockchange', () => this.onLockChange());
        
        document.addEventListener('mousedown', (e) => this.onMouseDown(e));
        document.addEventListener('mouseup', (e) => this.onMouseUp(e));

        
        canvas.addEventListener('click', () => {
            if (!this.locked) {
                canvas.requestPointerLock();
            }
        });
    }

    onMouseDown(e) {
        if (this.locked) {
            if (e.button === 0) this.keys['MouseLeft'] = true;
            if (e.button === 2) this.keys['MouseRight'] = true;
        }
    }


    onKeyDown(e) {
        this.keys[e.code] = true;
    }

    onKeyUp(e) {
        this.keys[e.code] = false;
    }

    onMouseUp(e) { // Need to handle mouse up too
         if (e.button === 0) this.keys['MouseLeft'] = false;
         if (e.button === 2) this.keys['MouseRight'] = false;
    }


    onMouseMove(e) {
        if (this.locked) {
            this.movementX += e.movementX;
            this.movementY += e.movementY;
        }
    }

    onLockChange() {
        this.locked = document.pointerLockElement === this.canvas;
        const instructions = document.getElementById('instructions');
        if (instructions) {
            instructions.style.display = this.locked ? 'none' : 'block';
        }
    }

    isDown(code) {
        return !!this.keys[code];
    }

    getMovement() {
        const x = this.movementX;
        const y = this.movementY;
        this.movementX = 0;
        this.movementY = 0;
        return { x, y };
    }
}
