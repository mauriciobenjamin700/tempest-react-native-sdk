MKDOCS := uvx --with-requirements docs/requirements.txt mkdocs

.DEFAULT_GOAL := help

.PHONY: help docs-build docs-deploy

help: ## List the available targets
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'

docs-build: ## Build the documentation site with --strict (fails on any warning)
	$(MKDOCS) build --strict

docs-deploy: docs-build ## Build and publish the site to the gh-pages branch (local, no GitHub Actions)
	$(MKDOCS) gh-deploy --force --no-history
