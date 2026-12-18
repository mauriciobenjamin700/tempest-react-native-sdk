MKDOCS := uvx --with-requirements docs/requirements.txt mkdocs

.DEFAULT_GOAL := help

.PHONY: help docs-build docs-deploy check build pack release-check publish tag

help: ## List the available targets
	@grep -E '^[a-zA-Z_-]+:.*?## ' $(MAKEFILE_LIST) | awk 'BEGIN {FS = ":.*?## "}; {printf "  \033[36m%-14s\033[0m %s\n", $$1, $$2}'

docs-build: ## Build the documentation site with --strict (fails on any warning)
	$(MKDOCS) build --strict

docs-deploy: docs-build ## Build and publish the site to the gh-pages branch (local, no GitHub Actions)
	$(MKDOCS) gh-deploy --force --no-history

PKG := tempest-react-native-sdk
VERSION := $(shell node -p "require('./packages/$(PKG)/package.json').version")

check: ## Lint, typecheck, every Jest suite and every repo check
	npm run lint
	npm run typecheck
	npm test
	npm run check:package
	npm run check:platform
	npm run check:sdk-boundary
	npm run check:component-size
	npm run check:parity
	node scripts/gen-subpath-reference.mjs --check

build: ## Build the package into packages/tempest-react-native-sdk/lib (ESM, CJS, d.ts)
	npm run build

pack: build ## Build and write the npm tarball to the repo root (inspect before publishing)
	npm pack -w $(PKG)

release-check: check docs-build pack ## Everything a release needs, without publishing
	@npm whoami >/dev/null 2>&1 || (echo "Not logged in to npm: run npm login" && exit 1)
	@npm view $(PKG)@$(VERSION) version >/dev/null 2>&1 && (echo "$(PKG)@$(VERSION) is already on npm" && exit 1) || true
	@echo "Ready to publish $(PKG)@$(VERSION)"

publish: ## Publish the package to npm (needs npm login; prepack rebuilds lib)
	npm publish -w $(PKG) --access public

tag: ## Create and push the v<version> git tag for the published version
	git tag -a v$(VERSION) -m "$(PKG) $(VERSION)"
	git push origin v$(VERSION)
