/* Game Mechanics: Car robbing, followers, jumping, nitro system, bird transformation, and vehicle collision effects */

const GAME_MECHANICS = (() => {
  let gameScene = null;
  
  // ===== FOLLOWER SYSTEM =====
  const followers = {
    list: [],
    active: null, // 'polandball' or 'cat'
    
    setScene(s) { gameScene = s; },
    
    createFollower(type) {
      if (!gameScene) return null;
      
      const size = 0.5;
      let geometry, material, mesh;
      
      if (type === 'polandball') {
        geometry = new THREE.SphereGeometry(size, 16, 16);
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = 64;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, 64, 64);
        ctx.fillStyle = '#d00'; ctx.fillRect(0, 0, 64, 32);
        ctx.fillStyle = '#000'; ctx.font = '20px Arial'; ctx.textAlign = 'center'; ctx.fillText('P', 32, 25);
        const texture = new THREE.CanvasTexture(canvas);
        material = new THREE.MeshPhongMaterial({ map: texture });
      } else {
        geometry = new THREE.BoxGeometry(size * 0.8, size * 1.2, size * 0.4);
        material = new THREE.MeshPhongMaterial({ color: 0xFFA500 });
      }
      
      mesh = new THREE.Mesh(geometry, material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.userData.isFollower = true;
      gameScene.add(mesh);
      
      return {
        mesh,
        type,
        targetPos: new THREE.Vector3(),
        velocity: new THREE.Vector3(),
        rotation: 0,
        jumpPhase: 0,
        onGround: true
      };
    },
    
    addFollower() {
      const type = this.active || 'polandball';
      const follower = this.createFollower(type);
      if (follower) this.list.push(follower);
      return follower;
    },
    
    removeAllFollowers() {
      if (!gameScene) return;
      for (const follower of this.list) {
        gameScene.remove(follower.mesh);
      }
      this.list = [];
    },
    
    updateFollowers(dt, playerPos, playerDir) {
      if (this.list.length === 0) return;
      
      let currentPos = playerPos.clone();
      
      for (let i = 0; i < this.list.length; i++) {
        const follower = this.list[i];
        const distance = 3 + i * 1.5; // 3m spacing, increases with more followers
        
        // Target position: behind the player
        follower.targetPos.copy(playerDir).multiplyScalar(-distance).add(playerPos);
        
        // Smooth movement toward target
        follower.mesh.position.lerp(follower.targetPos, Math.min(dt * 2, 1));
        
        // Face the direction of movement
        const moveDir = new THREE.Vector3().subVectors(follower.targetPos, follower.mesh.position);
        if (moveDir.length() > 0.1) {
          follower.mesh.lookAt(follower.mesh.position.clone().add(moveDir));
        }
        
        // Simple bobbing animation
        const baseY = follower.mesh.position.y;
        follower.mesh.position.y = baseY + Math.sin(Date.now() * 0.003 + i) * 0.1;
      }
    }
  };
  
  // ===== JUMPING SYSTEM =====
  const jumping = {
    isInAir: false,
    jumpVelocity: 0,
    jumpPower: 0,
    coyoteTimer: 0,
    additionalJumps: 0,
    maxAdditionalJumps: 3,
    lastJumpTime: 0,
    
    jump(jumpPower = 10) {
      this.jumpVelocity = jumpPower;
      this.isInAir = true;
      this.coyoteTimer = 0;
      this.additionalJumps = 0;
      this.lastJumpTime = Date.now();
      followers.addFollower(); // Add a new follower on jump
    },
    
    midAirJump(jumpPower = 8) {
      if (this.additionalJumps >= this.maxAdditionalJumps) return false;
      this.jumpVelocity = jumpPower;
      this.additionalJumps++;
      this.lastJumpTime = Date.now();
      followers.addFollower(); // Add a new follower per mid-air jump
      return true;
    },
    
    update(dt, playerPos, getGroundHeight) {
      const groundY = getGroundHeight(playerPos.x, playerPos.z);
      const gravity = 20;
      
      if (this.isInAir) {
        this.jumpVelocity -= gravity * dt;
        playerPos.y += this.jumpVelocity * dt;
        
        if (playerPos.y <= groundY) {
          playerPos.y = groundY;
          this.isInAir = false;
          this.jumpVelocity = 0;
          this.coyoteTimer = 0.15; // Can jump for 150ms after landing
        }
      } else {
        this.coyoteTimer -= dt;
        playerPos.y = groundY;
      }
      
      return playerPos.y - groundY;
    },
    
    canJump() {
      return this.coyoteTimer > 0 && !this.isInAir;
    }
  };
  
  // ===== NITRO SYSTEM =====
  const nitro = {
    maxNitro: 100,
    currentNitro: 100,
    consumptionRate: 15, // Per second at max speed
    recoveryRate: 5,     // Per second when idle
    boostMultiplier: 2,  // Speed multiplier when using nitro
    isActive: false,
    
    update(dt, currentSpeed, maxSpeed, isDriving) {
      if (this.currentNitro < this.maxNitro && !isDriving) {
        this.currentNitro = Math.min(this.maxNitro, this.currentNitro + this.recoveryRate * dt);
      }
    },
    
    consume(dt, speedRatio) {
      // Consume based on speed (faster = more consumption)
      const consumption = this.consumptionRate * speedRatio * dt;
      this.currentNitro = Math.max(0, this.currentNitro - consumption);
      return this.currentNitro > 0;
    },
    
    boost(dt) {
      if (this.currentNitro > 0) {
        this.isActive = true;
        this.consume(dt, 1);
        return this.boostMultiplier;
      }
      this.isActive = false;
      return 1;
    },
    
    reset() {
      this.currentNitro = this.maxNitro;
      this.isActive = false;
    },
    
    getLevel() {
      return this.currentNitro / this.maxNitro;
    }
  };
  
  // ===== VEHICLE SYSTEM =====
  const vehicleState = {
    currentVehicle: null,
    maxSpeedReduction: 0,
    vehicleMaxSpeeds: new Map(),
    collisionDamage: 0,
    
    enterVehicle(vehicleObject) {
      this.currentVehicle = vehicleObject;
      nitro.reset();
      
      // Set max speed for this vehicle
      const vehicleId = vehicleObject.id || vehicleObject.name;
      let maxSpeed = 50 + Math.random() * 20; // Random between 50-70 m/s
      
      if (this.vehicleMaxSpeeds.has(vehicleId)) {
        maxSpeed = this.vehicleMaxSpeeds.get(vehicleId);
      } else {
        this.vehicleMaxSpeeds.set(vehicleId, maxSpeed);
      }
      
      // Apply persistent speed reduction if exists
      if (this.maxSpeedReduction > 0) {
        maxSpeed = Math.max(10, maxSpeed - this.maxSpeedReduction);
      }
      
      vehicleObject.maxSpeed = maxSpeed;
      return maxSpeed;
    },
    
    exitVehicle() {
      this.currentVehicle = null;
      followers.removeAllFollowers(scene);
    },
    
    applyCollisionDamage() {
      if (!this.currentVehicle) return;
      
      const damage = Math.floor(Math.random() * (50 - 4 + 1)) + 4; // Random 4-50
      this.maxSpeedReduction += damage;
      
      const vehicleId = this.currentVehicle.id || this.currentVehicle.name;
      let baseMaxSpeed = this.vehicleMaxSpeeds.get(vehicleId) || 60;
      let newMaxSpeed = Math.max(10, baseMaxSpeed - this.maxSpeedReduction);
      
      this.currentVehicle.maxSpeed = newMaxSpeed;
      
      // If speed reaches 0 or below, destroy vehicle
      if (newMaxSpeed <= 0) {
        this.exitVehicle();
        return false; // Vehicle destroyed
      }
      
      return true;
    },
    
    robVehicle(vehicleObject) {
      this.enterVehicle(vehicleObject);
      followers.addFollower();
      followers.active = Math.random() > 0.5 ? 'polandball' : 'cat';
    }
  };
  
  // ===== BIRD TRANSFORMATION =====
  const birdForm = {
    isActive: false,
    duration: 60, // 60 seconds
    timeRemaining: 0,
    originalCamera: null,
    birdMesh: null,
    
    transformToBird(playerPos) {
      if (this.isActive) return;
      
      this.isActive = true;
      this.timeRemaining = this.duration;
      
      // Create bird mesh
      const geometry = new THREE.ConeGeometry(0.3, 0.6, 8);
      const material = new THREE.MeshPhongMaterial({ color: 0x8B4513 });
      this.birdMesh = new THREE.Mesh(geometry, material);
      this.birdMesh.position.copy(playerPos);
      this.birdMesh.position.y += 2;
      gameScene.add(this.birdMesh);
      
      // Hide player/vehicle
      vehicleState.exitVehicle();
      jumping.isInAir = true;
      jumping.jumpVelocity = 5;
    },
    
    update(dt, playerPos) {
      if (!this.isActive) return;
      
      this.timeRemaining -= dt;
      
      if (this.timeRemaining <= 0) {
        this.transformBack();
        return;
      }
      
      // Bird flight physics
      if (this.birdMesh) {
        this.birdMesh.position.y += Math.sin(Date.now() * 0.005) * dt;
        this.birdMesh.rotation.z += dt * 2;
      }
    },
    
    transformBack() {
      if (this.birdMesh && gameScene) {
        gameScene.remove(this.birdMesh);
        this.birdMesh = null;
      }
      this.isActive = false;
      this.timeRemaining = 0;
    },
    
    getRemainingTime() {
      return Math.ceil(this.timeRemaining);
    }
  };
  
  // ===== COLLISION DETECTION =====
  const collisionSystem = {
    checkVehicleCollision(playerVehicle, otherVehicles) {
      if (!playerVehicle) return;
      
      for (const other of otherVehicles) {
        if (!other || other === playerVehicle) continue;
        
        const dist = playerVehicle.position.distanceTo(other.position);
        if (dist < 2) { // Collision threshold
          // Other vehicle disappears
          if (other.parent) {
            other.parent.remove(other);
          }
          
          // Apply damage to player vehicle
          if (!vehicleState.applyCollisionDamage()) {
            // Vehicle destroyed
            console.log('Vehicle destroyed!');
          }
        }
      }
    },
    
    checkNPCCollision(playerVehicle, npcs) {
      if (!playerVehicle) return;
      
      for (const npc of npcs) {
        if (!npc || !npc.position) continue;
        
        const dist = playerVehicle.position.distanceTo(npc.position);
        if (dist < 1.5) { // NPC collision threshold
          birdForm.transformToBird(scene, playerVehicle.position);
          if (npc.parent) {
            npc.parent.remove(npc);
          }
        }
      }
    }
  };
  
  // ===== INPUT HANDLING =====
  const inputs = {
    keys: {},
    isJumping: false,
    isAccelerating: false,
    isBoosting: false,
    
    init() {
      window.addEventListener('keydown', e => {
        this.keys[e.key.toLowerCase()] = true;
        
        // Jump with Space
        if (e.key === ' ' && !this.isJumping && jumping.canJump()) {
          jumping.jump();
          this.isJumping = true;
        }
        
        // Mid-air jump with Space (if already jumping)
        if (e.key === ' ' && jumping.isInAir && !this.isJumping) {
          jumping.midAirJump();
        }
        
        // Nitro boost with Shift
        if (e.key === 'Shift' && nitro.currentNitro > 0) {
          this.isBoosting = true;
        }
        
        // Rob vehicle with R
        if (e.key.toLowerCase() === 'r' && vehicleState.currentVehicle) {
          vehicleState.robVehicle(vehicleState.currentVehicle);
        }
      });
      
      window.addEventListener('keyup', e => {
        this.keys[e.key.toLowerCase()] = false;
        
        if (e.key === ' ') {
          this.isJumping = false;
        }
        
        if (e.key === 'Shift') {
          this.isBoosting = false;
        }
      });
    },
    
    isKeyPressed(key) {
      return this.keys[key.toLowerCase()] || false;
    }
  };
  
  // ===== UI DISPLAY =====
  const ui = {
    nitroBar: null,
    speedDisplay: null,
    birdTimerDisplay: null,
    followerCountDisplay: null,
    
    init(container) {
      // Nitro bar
      this.nitroBar = document.createElement('div');
      this.nitroBar.style.cssText = `
        position: fixed; bottom: 20px; right: 20px; width: 200px; height: 30px;
        background: rgba(50, 50, 50, 0.8); border: 2px solid #0f0;
        border-radius: 5px; overflow: hidden; z-index: 100;
      `;
      container.appendChild(this.nitroBar);
      
      const nitroFill = document.createElement('div');
      nitroFill.style.cssText = `
        height: 100%; background: linear-gradient(90deg, #0f0, #ff0, #f00);
        width: 100%; transition: width 0.1s;
      `;
      this.nitroBar.appendChild(nitroFill);
      
      // Speed display
      this.speedDisplay = document.createElement('div');
      this.speedDisplay.style.cssText = `
        position: fixed; bottom: 60px; right: 20px; color: #fff;
        background: rgba(50, 50, 50, 0.8); padding: 10px; border-radius: 5px;
        font-family: monospace; z-index: 100;
      `;
      container.appendChild(this.speedDisplay);
      
      // Bird timer
      this.birdTimerDisplay = document.createElement('div');
      this.birdTimerDisplay.style.cssText = `
        position: fixed; top: 20px; right: 20px; color: #f00;
        background: rgba(50, 50, 50, 0.8); padding: 10px; border-radius: 5px;
        font-family: monospace; display: none; z-index: 100;
      `;
      container.appendChild(this.birdTimerDisplay);
      
      // Follower count
      this.followerCountDisplay = document.createElement('div');
      this.followerCountDisplay.style.cssText = `
        position: fixed; top: 60px; right: 20px; color: #0ff;
        background: rgba(50, 50, 50, 0.8); padding: 10px; border-radius: 5px;
        font-family: monospace; z-index: 100;
      `;
      container.appendChild(this.followerCountDisplay);
    },
    
    update(currentSpeed, maxSpeed) {
      if (this.nitroBar) {
        const level = nitro.getLevel();
        this.nitroBar.firstChild.style.width = (level * 100) + '%';
        this.nitroBar.firstChild.style.background = 
          level > 0.5 ? 'linear-gradient(90deg, #0f0, #ff0)' :
          level > 0.2 ? 'linear-gradient(90deg, #ff0, #f00)' :
          '#f00';
      }
      
      if (this.speedDisplay) {
        this.speedDisplay.textContent = `Speed: ${currentSpeed.toFixed(1)}/${maxSpeed.toFixed(0)} m/s\nNitro: ${nitro.currentNitro.toFixed(0)}/${nitro.maxNitro}`;
      }
      
      if (birdForm.isActive) {
        this.birdTimerDisplay.style.display = 'block';
        this.birdTimerDisplay.textContent = `Bird Form: ${birdForm.getRemainingTime()}s`;
      } else {
        this.birdTimerDisplay.style.display = 'none';
      }
      
      if (this.followerCountDisplay) {
        this.followerCountDisplay.textContent = `Followers: ${followers.list.length}`;
      }
    }
  };
  
  return {
    // Initialize all systems
    init(gameSceneObj) {
      followers.setScene(gameSceneObj);
      inputs.init();
      ui.init(document.body);
    },
    
    // Update all systems
    update(dt, playerPos, playerDir, currentSpeed, maxSpeed, getGroundHeight) {
      // Update jumping
      jumping.update(dt, playerPos, getGroundHeight);
      
      // Update nitro
      nitro.update(dt, currentSpeed, maxSpeed, inputs.isAccelerating);
      
      // Apply boost if active
      let speedMultiplier = 1;
      if (inputs.isBoosting && vehicleState.currentVehicle) {
        speedMultiplier = nitro.boost(dt);
      }
      
      // Update followers
      followers.updateFollowers(dt, playerPos, playerDir);
      
      // Update bird transformation
      birdForm.update(dt, playerPos);
      
      // Update UI
      ui.update(currentSpeed, maxSpeed);
      
      return { speedMultiplier, isInAir: jumping.isInAir, height: playerPos.y };
    },
    
    // Vehicle events
    onEnterVehicle(vehicleObject) {
      vehicleState.enterVehicle(vehicleObject);
    },
    
    onRobVehicle(vehicleObject) {
      vehicleState.robVehicle(vehicleObject);
    },
    
    onExitVehicle() {
      vehicleState.exitVehicle();
    },
    
    // Collision events
    onVehicleCollision(otherVehicles) {
      collisionSystem.checkVehicleCollision(vehicleState.currentVehicle, otherVehicles);
    },
    
    onNPCCollision(npcs) {
      collisionSystem.checkNPCCollision(vehicleState.currentVehicle, npcs);
    },
    
    // Input queries
    isJumping() { return jumping.isInAir; },
    canJump() { return jumping.canJump(); },
    getFollowerCount() { return followers.list.length; },
    getCurrentNitro() { return nitro.currentNitro; },
    getMaxNitro() { return nitro.maxNitro; },
    isInBirdForm() { return birdForm.isActive; },
    getSpeedReduction() { return vehicleState.maxSpeedReduction; },
    
    // HUD elements for integration
    getBirdMesh() { return birdForm.birdMesh; }
  };
})();
