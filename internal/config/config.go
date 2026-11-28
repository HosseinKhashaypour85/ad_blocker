package config

import (
	"fmt"
	"os"
)

type Config struct {
	DatabaseURL string
	AdminKey    string
	Address     string
}

func Load() (Config, error) {
	cfg := Config{
		DatabaseURL: os.Getenv("DATABASE_URL"),
		AdminKey:    os.Getenv("ADMIN_API_KEY"),
		Address:     ":8080",
	}
	if cfg.DatabaseURL == "" || cfg.AdminKey == "" {
		return Config{}, fmt.Errorf("DATABASE_URL and ADMIN_API_KEY must be set")
	}
	return cfg, nil
}
