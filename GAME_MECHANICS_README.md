# Game Mechanics Enhancement Guide

This document describes the new game mechanics added to the Road Rules Trainer game.

## Features Implemented

### 1. **Nitro System**
- **Display**: Nitro bar in the bottom-right corner with color gradient (green → yellow → red)
- **Control**: Press and hold **Shift** to boost
- **Mechanics**:
  - Maximum nitro: 100 units
  - Consumption: Nitro depletes faster when driving at high speeds
  - Recovery: Nitro slowly regenerates when the vehicle is idle
  - Speed Multiplier: Nitro provides 2x speed boost when active
  - Each vehicle has a unique max speed (50-70 m/s range)

### 2. **Car Robbing System**
- **Action**: Press **R** to rob the current vehicle you're in
- **Effects**:
  - A polandball or cat spawns and follows you 3+ meters behind
  - Multiple followers can be collected by robbing multiple vehicles
  - Each follower adds ~1.5m to the spacing distance

### 3. **Jumping Mechanics**
- **Jump**: Press **Space** to jump
  - Initial jump height: 1 meter
  - Gravity: 20 m/s²
- **Mid-Air Jumping**: Press **Space** again while in the air to jump again
  - Maximum 3 additional jumps allowed
  - Each mid-air jump spawns a new follower
- **Coyote Time**: Can jump for up to 150ms after landing on the ground
- **Features**:
  - Can jump on buildings and terrain
  - Followers bob up and down in sync
  - Display current height and air status in HUD

### 4. **Vehicle Collision System**
- **Vehicle Collisions**: When hitting another vehicle
  - Other vehicle disappears
  - Your max speed is reduced by 4-50 (randomly) m/s
  - Penalty persists across vehicles
  - If max speed drops to 0 or below, your vehicle is destroyed
  
- **NPC Collisions**: When hitting an NPC with your car
  - You transform into a bird form for 60 seconds
  - The NPC disappears
  - You can fly around freely for the duration
  - After time expires, you transform back

### 5. **Bird Transformation**
- **Trigger**: Hit an NPC with your car
- **Duration**: 60 seconds
- **Effects**:
  - Visible bird mesh appears above the collision point
  - Bird performs a gentle flying animation
  - Timer displays in top-right corner (red text)
  - Automatic transformation back when time expires
  - Vehicle is hidden during bird form

### 6. **Followers System**
- **Types**: Polandball (white/red sphere) or Cat (orange cube)
- **Behavior**:
  - Follow the player 3+ meters behind in formation
  - Each additional follower adds 1.5m spacing
  - Smooth movement interpolation
  - Bobbing animation synchronized across all followers
  - Each jump (ground or mid-air) adds a new follower
  - Display current follower count in top-right HUD

## Controls

| Key | Action |
|-----|--------|
| **Space** | Jump (or mid-air jump) |
| **Shift** | Nitro Boost (while driving) |
| **R** | Rob Vehicle (while in a car) |

## HUD Display Elements

### Bottom-Right Corner
- **Nitro Bar**: Visual representation of nitro fuel (200px wide)
- **Speed Display**: Current speed / Max speed (m/s) and nitro level

### Top-Right Corner
- **Bird Form Timer**: Shows remaining time in bird form (red, only visible in bird form)
- **Follower Count**: Current number of followers (cyan text)

## Implementation Details

### File: `game-mechanics.js`
- Modular system with separate subsystems for each mechanic
- Uses THREE.js for 3D mesh creation
- Integrates with existing game loop without modifying core logic
- Automatic UI creation and management

### Integration Points
- Added to `index.html` after `car.js`
- Initialized in game setup after `initAtmosphere()`
- Updated each frame in the game loop with game state

### Configuration Values (in game-mechanics.js)

**Nitro System:**
- `maxNitro`: 100
- `consumptionRate`: 15 (per second)
- `recoveryRate`: 5 (per second)
- `boostMultiplier`: 2.0x

**Jumping:**
- `maxAdditionalJumps`: 3
- `coyoteTimer`: 0.15 seconds

**Bird Form:**
- `duration`: 60 seconds

**Followers:**
- `base distance`: 3 meters
- `spacing increment`: 1.5 meters per follower

## Customization Guide

To adjust game mechanics, edit the constant values in `game-mechanics.js`:

```javascript
// Nitro System
nitro: {
  maxNitro: 100,              // Change total fuel
  consumptionRate: 15,        // Change depletion speed
  recoveryRate: 5,            // Change regeneration speed
  boostMultiplier: 2,         // Change speed boost factor
}

// Jumping
jumping: {
  maxAdditionalJumps: 3,      // Max mid-air jumps
  jumpPower: 10,              // Initial jump velocity
}

// Bird Form
birdForm: {
  duration: 60,               // Seconds in bird form
}

// Followers
followers: {
  base_distance: 3,           // Start following distance
  spacing_increment: 1.5,     // Distance between followers
}
```

## Future Enhancement Ideas

1. **Sounds**: Add sound effects for jumps, nitro boost, transformations
2. **Animations**: Enhanced bird flying, follower animations
3. **Particles**: Nitro boost particle effects, landing dust clouds
4. **Leaderboard**: Track number of followers, nitro efficiency
5. **Customization**: Choose follower appearance (different animals, colors)
6. **Power-ups**: Speed boost pickups, nitro refills, extra jumps
7. **Obstacles**: Nitro walls, jumping challenges
8. **Achievements**: Special badges for reaching certain follower counts
