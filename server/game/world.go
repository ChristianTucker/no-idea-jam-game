package game

import "github.com/mlange-42/ark/ecs"

// Components — plain Go structs, no interfaces needed.

type Position struct {
	X, Y, Z float64
}

type Velocity struct {
	DX, DY, DZ float64
}

// NetworkID links an ECS entity to a network connection.
type NetworkID struct {
	ConnID uint64
}

// World holds the Ark ECS world and reusable mappers.
type World struct {
	ECS    *ecs.World
	Players *ecs.Map3[Position, Velocity, NetworkID]
}

// NewWorld creates and initializes the game world.
func NewWorld() *World {
	w := ecs.NewWorld()
	return &World{
		ECS:     &w,
		Players: ecs.NewMap3[Position, Velocity, NetworkID](&w),
	}
}
