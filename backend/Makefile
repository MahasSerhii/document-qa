ROOT := ..

.PHONY: dev install clean services env db db-reset test lint typecheck cost stop

dev: env install services db
	yarn dev

env:
	@test -f $(ROOT)/.env || cp $(ROOT)/.env.example $(ROOT)/.env

install:
	yarn install

clean:
	rm -rf node_modules dist

services:
	docker compose -f $(ROOT)/docker-compose.yml up -d --wait db parser

db:
	yarn db:setup

db-reset:
	yarn db:reset

cost:
	yarn cost

test:
	yarn test

typecheck:
	yarn typecheck

lint:
	yarn lint

stop:
	docker compose -f $(ROOT)/docker-compose.yml down
