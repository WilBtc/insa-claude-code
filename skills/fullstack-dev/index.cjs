/**
 * Full-Stack Development Skill
 * Comprehensive web development capabilities
 *
 * @version 1.0.0
 * @author INSA Automation Corp
 */

const { execSync, spawn } = require('child_process');
const path = require('path');
const fs = require('fs');

class FullStackDevSkill {
    constructor() {
        this.name = 'fullstack-dev';
        this.version = '1.0.0';
        this.cacheEnabled = true;
        this.cacheTTL = 300;
        this._cache = new Map();
    }

    async initialize() {
        return { success: true, skill: this.name, version: this.version };
    }

    /**
     * Analyze project structure and tech stack
     */
    async analyzeProject({ projectPath, limit = 20 }) {
        const analysis = {
            timestamp: new Date().toISOString(),
            projectPath,
            techStack: [],
            structure: {},
            recommendations: []
        };

        try {
            // Check for package.json (Node.js/Frontend)
            const packageJsonPath = path.join(projectPath, 'package.json');
            if (fs.existsSync(packageJsonPath)) {
                const pkg = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8'));
                analysis.techStack.push({
                    type: 'frontend',
                    name: pkg.name,
                    version: pkg.version,
                    framework: this._detectFramework(pkg.dependencies || {}),
                    devDeps: Object.keys(pkg.devDependencies || {}).length,
                    deps: Object.keys(pkg.dependencies || {}).length
                });
            }

            // Check for Python projects
            const pyprojectPath = path.join(projectPath, 'pyproject.toml');
            const requirementsPath = path.join(projectPath, 'requirements.txt');
            if (fs.existsSync(pyprojectPath) || fs.existsSync(requirementsPath)) {
                analysis.techStack.push({
                    type: 'backend',
                    language: 'Python',
                    framework: this._detectPythonFramework(projectPath)
                });
            }

            // Check for Docker
            if (fs.existsSync(path.join(projectPath, 'Dockerfile')) ||
                fs.existsSync(path.join(projectPath, 'docker-compose.yml'))) {
                analysis.techStack.push({
                    type: 'containerization',
                    tool: 'Docker'
                });
            }

            // Generate recommendations
            analysis.recommendations = this._generateRecommendations(analysis.techStack);

        } catch (error) {
            analysis.error = error.message;
        }

        return analysis;
    }

    /**
     * Generate component/module boilerplate
     */
    async generateBoilerplate({ type, name, options = {} }) {
        const templates = {
            'react-component': this._reactComponentTemplate(name, options),
            'react-hook': this._reactHookTemplate(name, options),
            'vue-component': this._vueComponentTemplate(name, options),
            'vue-composable': this._vueComposableTemplate(name, options),
            'fastapi-router': this._fastapiRouterTemplate(name, options),
            'fastapi-model': this._fastapiModelTemplate(name, options),
            'express-router': this._expressRouterTemplate(name, options),
            'go-handler': this._goHandlerTemplate(name, options),
            'go-model': this._goModelTemplate(name, options),
            'rust-handler': this._rustHandlerTemplate(name, options),
            'rust-model': this._rustModelTemplate(name, options),
            'prisma-model': this._prismaModelTemplate(name, options),
            'docker-compose': this._dockerComposeTemplate(name, options)
        };

        const template = templates[type];
        if (!template) {
            return {
                error: `Unknown template type: ${type}`,
                available: Object.keys(templates)
            };
        }

        return {
            type,
            name,
            code: template,
            filename: this._getFilename(type, name),
            instructions: this._getInstructions(type, name)
        };
    }

    /**
     * Lint and analyze code quality
     */
    async analyzeCodeQuality({ code, language, strict = false }) {
        const issues = [];
        const suggestions = [];

        if (language === 'typescript' || language === 'javascript') {
            // Check for common issues
            if (code.includes('any')) {
                issues.push({
                    severity: 'warning',
                    message: 'Avoid using "any" type - use specific types',
                    line: this._findLine(code, 'any')
                });
            }
            if (code.includes('console.log')) {
                issues.push({
                    severity: 'info',
                    message: 'Remove console.log statements in production',
                    line: this._findLine(code, 'console.log')
                });
            }
            if (!code.includes('export')) {
                suggestions.push('Consider exporting the module for reusability');
            }
        }

        if (language === 'python') {
            if (code.includes('import *')) {
                issues.push({
                    severity: 'warning',
                    message: 'Avoid wildcard imports - import specific names'
                });
            }
            if (!code.includes('def ') && !code.includes('class ')) {
                suggestions.push('Consider organizing code into functions or classes');
            }
            if (code.includes('except:') && !code.includes('except Exception')) {
                issues.push({
                    severity: 'error',
                    message: 'Avoid bare except clauses - catch specific exceptions'
                });
            }
        }

        return {
            language,
            linesOfCode: code.split('\n').length,
            issues,
            suggestions,
            score: Math.max(0, 100 - issues.length * 10 - suggestions.length * 5)
        };
    }

    /**
     * Generate API documentation
     */
    async generateApiDocs({ endpoints, format = 'openapi' }) {
        if (format === 'openapi') {
            return this._generateOpenApiSpec(endpoints);
        } else if (format === 'markdown') {
            return this._generateMarkdownDocs(endpoints);
        }
        return { error: `Unknown format: ${format}` };
    }

    /**
     * Database schema helper
     */
    async generateSchema({ tables, orm = 'prisma' }) {
        if (orm === 'prisma') {
            return this._generatePrismaSchema(tables);
        } else if (orm === 'sqlalchemy') {
            return this._generateSqlAlchemyModels(tables);
        }
        return { error: `Unknown ORM: ${orm}` };
    }

    // Private helper methods
    _detectFramework(deps) {
        if (deps.next) return 'Next.js';
        if (deps.react) return 'React';
        if (deps.vue) return 'Vue';
        if (deps.nuxt) return 'Nuxt';
        if (deps.svelte) return 'Svelte';
        if (deps.express) return 'Express';
        return 'Unknown';
    }

    _detectPythonFramework(projectPath) {
        const reqPath = path.join(projectPath, 'requirements.txt');
        if (fs.existsSync(reqPath)) {
            const content = fs.readFileSync(reqPath, 'utf-8');
            if (content.includes('fastapi')) return 'FastAPI';
            if (content.includes('django')) return 'Django';
            if (content.includes('flask')) return 'Flask';
        }
        return 'Unknown';
    }

    _generateRecommendations(techStack) {
        const recs = [];
        const hasDocker = techStack.some(t => t.type === 'containerization');
        const hasFrontend = techStack.some(t => t.type === 'frontend');
        const hasBackend = techStack.some(t => t.type === 'backend');

        if (!hasDocker) {
            recs.push('Consider adding Docker for consistent deployments');
        }
        if (hasFrontend && !hasBackend) {
            recs.push('Consider adding a backend API for data persistence');
        }
        return recs;
    }

    _reactComponentTemplate(name, options) {
        const { typescript = true, withState = false } = options;
        const ext = typescript ? 'tsx' : 'jsx';
        const propsType = typescript ? `
interface ${name}Props {
  title: string;
  className?: string;
}
` : '';
        const propsArg = typescript ? `{ title, className }: ${name}Props` : '{ title, className }';
        const stateHook = withState ? `\n  const [state, setState] = useState<string>('');` : '';

        return `${typescript ? `import { ${withState ? 'useState, ' : ''}FC } from 'react';` : `import React${withState ? ', { useState }' : ''} from 'react';`}
${propsType}
export const ${name}${typescript ? `: FC<${name}Props>` : ''} = (${propsArg}) => {${stateHook}
  return (
    <div className={className}>
      <h2>{title}</h2>
    </div>
  );
};

export default ${name};
`;
    }

    _reactHookTemplate(name, options) {
        return `import { useState, useEffect, useCallback } from 'react';

interface ${name}Options {
  initialValue?: string;
}

interface ${name}Return {
  value: string;
  setValue: (val: string) => void;
  reset: () => void;
  isLoading: boolean;
}

export function ${name}(options: ${name}Options = {}): ${name}Return {
  const { initialValue = '' } = options;
  const [value, setValue] = useState(initialValue);
  const [isLoading, setIsLoading] = useState(false);

  const reset = useCallback(() => {
    setValue(initialValue);
  }, [initialValue]);

  useEffect(() => {
    // Effect logic here
  }, [value]);

  return { value, setValue, reset, isLoading };
}
`;
    }

    _vueComponentTemplate(name, options) {
        const { typescript = true, withPinia = false } = options;
        const scriptLang = typescript ? ' lang="ts"' : '';
        const piniaImport = withPinia ? `\nimport { useStore } from '@/stores'` : '';
        const piniaUse = withPinia ? `\nconst store = useStore()` : '';

        return `<script setup${scriptLang}>${piniaImport}
import { ref, computed, onMounted } from 'vue'

interface Props {
  title: string
  variant?: 'primary' | 'secondary'
}

const props = withDefaults(defineProps<Props>(), {
  variant: 'primary'
})

const emit = defineEmits<{
  (e: 'click', value: string): void
  (e: 'update', data: object): void
}>()
${piniaUse}
const count = ref(0)
const isLoading = ref(false)

const displayTitle = computed(() => \`\${props.title} (\${count.value})\`)

const handleClick = () => {
  count.value++
  emit('click', props.title)
}

onMounted(() => {
  // Component mounted
})
</script>

<template>
  <div class="${name.toLowerCase()}" :class="[variant]">
    <h2>{{ displayTitle }}</h2>
    <button @click="handleClick" :disabled="isLoading">
      Click me
    </button>
    <slot />
  </div>
</template>

<style scoped>
.${name.toLowerCase()} {
  padding: 1rem;
  border-radius: 0.5rem;
}

.${name.toLowerCase()}.primary {
  background-color: #3b82f6;
  color: white;
}

.${name.toLowerCase()}.secondary {
  background-color: #6b7280;
  color: white;
}
</style>
`;
    }

    _vueComposableTemplate(name, options) {
        return `import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import type { Ref } from 'vue'

interface ${name}Options {
  initialValue?: string
  autoFetch?: boolean
}

interface ${name}Return {
  data: Ref<string>
  isLoading: Ref<boolean>
  error: Ref<Error | null>
  execute: () => Promise<void>
  reset: () => void
}

export function use${name}(options: ${name}Options = {}): ${name}Return {
  const { initialValue = '', autoFetch = false } = options

  const data = ref(initialValue)
  const isLoading = ref(false)
  const error = ref<Error | null>(null)

  const execute = async () => {
    isLoading.value = true
    error.value = null
    try {
      // Implement your logic here
      // const response = await fetch('/api/...')
      // data.value = await response.json()
    } catch (e) {
      error.value = e instanceof Error ? e : new Error('Unknown error')
    } finally {
      isLoading.value = false
    }
  }

  const reset = () => {
    data.value = initialValue
    error.value = null
  }

  // Watch for changes
  watch(data, (newValue) => {
    // React to data changes
  })

  onMounted(() => {
    if (autoFetch) {
      execute()
    }
  })

  onUnmounted(() => {
    // Cleanup if needed
  })

  return {
    data,
    isLoading,
    error,
    execute,
    reset
  }
}
`;
    }

    _goHandlerTemplate(name, options) {
        const nameLower = name.toLowerCase();
        const { framework = 'gin' } = options;

        if (framework === 'fiber') {
            return `package handlers

import (
	"strconv"

	"github.com/gofiber/fiber/v2"
	"yourapp/internal/models"
	"yourapp/internal/services"
)

type ${name}Handler struct {
	service *services.${name}Service
}

func New${name}Handler(service *services.${name}Service) *${name}Handler {
	return &${name}Handler{service: service}
}

// List${name}s godoc
// @Summary List all ${nameLower}s
// @Tags ${nameLower}s
// @Accept json
// @Produce json
// @Param page query int false "Page number"
// @Param limit query int false "Items per page"
// @Success 200 {array} models.${name}
// @Router /${nameLower}s [get]
func (h *${name}Handler) List(c *fiber.Ctx) error {
	page := c.QueryInt("page", 1)
	limit := c.QueryInt("limit", 10)

	items, err := h.service.FindAll(page, limit)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": err.Error(),
		})
	}

	return c.JSON(items)
}

// Create${name} godoc
// @Summary Create a new ${nameLower}
// @Tags ${nameLower}s
// @Accept json
// @Produce json
// @Param ${nameLower} body models.Create${name}Request true "${name} data"
// @Success 201 {object} models.${name}
// @Router /${nameLower}s [post]
func (h *${name}Handler) Create(c *fiber.Ctx) error {
	var req models.Create${name}Request
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "Invalid request body",
		})
	}

	item, err := h.service.Create(&req)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": err.Error(),
		})
	}

	return c.Status(fiber.StatusCreated).JSON(item)
}

// Get${name} godoc
// @Summary Get a ${nameLower} by ID
// @Tags ${nameLower}s
// @Accept json
// @Produce json
// @Param id path int true "${name} ID"
// @Success 200 {object} models.${name}
// @Router /${nameLower}s/{id} [get]
func (h *${name}Handler) GetByID(c *fiber.Ctx) error {
	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "Invalid ID",
		})
	}

	item, err := h.service.FindByID(id)
	if err != nil {
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{
			"error": "Not found",
		})
	}

	return c.JSON(item)
}

// Update${name} godoc
// @Summary Update a ${nameLower}
// @Tags ${nameLower}s
// @Accept json
// @Produce json
// @Param id path int true "${name} ID"
// @Param ${nameLower} body models.Update${name}Request true "${name} data"
// @Success 200 {object} models.${name}
// @Router /${nameLower}s/{id} [put]
func (h *${name}Handler) Update(c *fiber.Ctx) error {
	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "Invalid ID",
		})
	}

	var req models.Update${name}Request
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "Invalid request body",
		})
	}

	item, err := h.service.Update(id, &req)
	if err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": err.Error(),
		})
	}

	return c.JSON(item)
}

// Delete${name} godoc
// @Summary Delete a ${nameLower}
// @Tags ${nameLower}s
// @Param id path int true "${name} ID"
// @Success 204 "No Content"
// @Router /${nameLower}s/{id} [delete]
func (h *${name}Handler) Delete(c *fiber.Ctx) error {
	id, err := strconv.Atoi(c.Params("id"))
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{
			"error": "Invalid ID",
		})
	}

	if err := h.service.Delete(id); err != nil {
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{
			"error": err.Error(),
		})
	}

	return c.SendStatus(fiber.StatusNoContent)
}

// RegisterRoutes registers all routes for ${name}
func (h *${name}Handler) RegisterRoutes(app *fiber.App) {
	group := app.Group("/${nameLower}s")
	group.Get("/", h.List)
	group.Post("/", h.Create)
	group.Get("/:id", h.GetByID)
	group.Put("/:id", h.Update)
	group.Delete("/:id", h.Delete)
}
`;
        }

        // Default: Gin framework
        return `package handlers

import (
	"net/http"
	"strconv"

	"github.com/gin-gonic/gin"
	"yourapp/internal/models"
	"yourapp/internal/services"
)

type ${name}Handler struct {
	service *services.${name}Service
}

func New${name}Handler(service *services.${name}Service) *${name}Handler {
	return &${name}Handler{service: service}
}

// List${name}s godoc
// @Summary List all ${nameLower}s
// @Tags ${nameLower}s
// @Accept json
// @Produce json
// @Param page query int false "Page number"
// @Param limit query int false "Items per page"
// @Success 200 {array} models.${name}
// @Router /${nameLower}s [get]
func (h *${name}Handler) List(c *gin.Context) {
	page, _ := strconv.Atoi(c.DefaultQuery("page", "1"))
	limit, _ := strconv.Atoi(c.DefaultQuery("limit", "10"))

	items, err := h.service.FindAll(page, limit)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, items)
}

// Create${name} godoc
// @Summary Create a new ${nameLower}
// @Tags ${nameLower}s
// @Accept json
// @Produce json
// @Param ${nameLower} body models.Create${name}Request true "${name} data"
// @Success 201 {object} models.${name}
// @Router /${nameLower}s [post]
func (h *${name}Handler) Create(c *gin.Context) {
	var req models.Create${name}Request
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	item, err := h.service.Create(&req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusCreated, item)
}

// Get${name} godoc
// @Summary Get a ${nameLower} by ID
// @Tags ${nameLower}s
// @Accept json
// @Produce json
// @Param id path int true "${name} ID"
// @Success 200 {object} models.${name}
// @Router /${nameLower}s/{id} [get]
func (h *${name}Handler) GetByID(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return
	}

	item, err := h.service.FindByID(id)
	if err != nil {
		c.JSON(http.StatusNotFound, gin.H{"error": "Not found"})
		return
	}

	c.JSON(http.StatusOK, item)
}

// Update${name} godoc
// @Summary Update a ${nameLower}
// @Tags ${nameLower}s
// @Accept json
// @Produce json
// @Param id path int true "${name} ID"
// @Param ${nameLower} body models.Update${name}Request true "${name} data"
// @Success 200 {object} models.${name}
// @Router /${nameLower}s/{id} [put]
func (h *${name}Handler) Update(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return
	}

	var req models.Update${name}Request
	if err := c.ShouldBindJSON(&req); err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": err.Error()})
		return
	}

	item, err := h.service.Update(id, &req)
	if err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.JSON(http.StatusOK, item)
}

// Delete${name} godoc
// @Summary Delete a ${nameLower}
// @Tags ${nameLower}s
// @Param id path int true "${name} ID"
// @Success 204 "No Content"
// @Router /${nameLower}s/{id} [delete]
func (h *${name}Handler) Delete(c *gin.Context) {
	id, err := strconv.Atoi(c.Param("id"))
	if err != nil {
		c.JSON(http.StatusBadRequest, gin.H{"error": "Invalid ID"})
		return
	}

	if err := h.service.Delete(id); err != nil {
		c.JSON(http.StatusInternalServerError, gin.H{"error": err.Error()})
		return
	}

	c.Status(http.StatusNoContent)
}

// RegisterRoutes registers all routes for ${name}
func (h *${name}Handler) RegisterRoutes(r *gin.RouterGroup) {
	group := r.Group("/${nameLower}s")
	{
		group.GET("", h.List)
		group.POST("", h.Create)
		group.GET("/:id", h.GetByID)
		group.PUT("/:id", h.Update)
		group.DELETE("/:id", h.Delete)
	}
}
`;
    }

    _goModelTemplate(name, options) {
        const nameLower = name.toLowerCase();
        return `package models

import (
	"time"

	"gorm.io/gorm"
)

// ${name} represents a ${nameLower} entity
type ${name} struct {
	ID          uint           \`json:"id" gorm:"primaryKey"\`
	Name        string         \`json:"name" gorm:"size:255;not null"\`
	Description *string        \`json:"description" gorm:"type:text"\`
	IsActive    bool           \`json:"is_active" gorm:"default:true"\`
	CreatedAt   time.Time      \`json:"created_at"\`
	UpdatedAt   time.Time      \`json:"updated_at"\`
	DeletedAt   gorm.DeletedAt \`json:"-" gorm:"index"\`
}

// TableName overrides the table name
func (${name}) TableName() string {
	return "${nameLower}s"
}

// Create${name}Request represents the request body for creating a ${nameLower}
type Create${name}Request struct {
	Name        string  \`json:"name" binding:"required,min=1,max=255"\`
	Description *string \`json:"description"\`
	IsActive    *bool   \`json:"is_active"\`
}

// Update${name}Request represents the request body for updating a ${nameLower}
type Update${name}Request struct {
	Name        *string \`json:"name" binding:"omitempty,min=1,max=255"\`
	Description *string \`json:"description"\`
	IsActive    *bool   \`json:"is_active"\`
}

// ${name}Response represents the response for a ${nameLower}
type ${name}Response struct {
	ID          uint      \`json:"id"\`
	Name        string    \`json:"name"\`
	Description *string   \`json:"description,omitempty"\`
	IsActive    bool      \`json:"is_active"\`
	CreatedAt   time.Time \`json:"created_at"\`
	UpdatedAt   time.Time \`json:"updated_at"\`
}

// ToResponse converts ${name} to ${name}Response
func (m *${name}) ToResponse() *${name}Response {
	return &${name}Response{
		ID:          m.ID,
		Name:        m.Name,
		Description: m.Description,
		IsActive:    m.IsActive,
		CreatedAt:   m.CreatedAt,
		UpdatedAt:   m.UpdatedAt,
	}
}

// List${name}Response represents paginated list response
type List${name}Response struct {
	Items      []*${name}Response \`json:"items"\`
	Total      int64              \`json:"total"\`
	Page       int                \`json:"page"\`
	PerPage    int                \`json:"per_page"\`
	TotalPages int                \`json:"total_pages"\`
}
`;
    }

    _rustHandlerTemplate(name, options) {
        const nameLower = name.toLowerCase();
        const { framework = 'actix' } = options;

        if (framework === 'axum') {
            return `use axum::{
    extract::{Path, Query, State},
    http::StatusCode,
    response::IntoResponse,
    Json,
};
use serde::{Deserialize, Serialize};
use std::sync::Arc;

use crate::models::${nameLower}::{${name}, Create${name}Request, Update${name}Request};
use crate::services::${nameLower}_service::${name}Service;
use crate::error::AppError;

#[derive(Debug, Deserialize)]
pub struct ListParams {
    page: Option<i32>,
    limit: Option<i32>,
}

/// List all ${nameLower}s
pub async fn list_${nameLower}s(
    State(service): State<Arc<${name}Service>>,
    Query(params): Query<ListParams>,
) -> Result<impl IntoResponse, AppError> {
    let page = params.page.unwrap_or(1);
    let limit = params.limit.unwrap_or(10);

    let items = service.find_all(page, limit).await?;
    Ok(Json(items))
}

/// Create a new ${nameLower}
pub async fn create_${nameLower}(
    State(service): State<Arc<${name}Service>>,
    Json(payload): Json<Create${name}Request>,
) -> Result<impl IntoResponse, AppError> {
    let item = service.create(payload).await?;
    Ok((StatusCode::CREATED, Json(item)))
}

/// Get a ${nameLower} by ID
pub async fn get_${nameLower}(
    State(service): State<Arc<${name}Service>>,
    Path(id): Path<i32>,
) -> Result<impl IntoResponse, AppError> {
    let item = service.find_by_id(id).await?;
    match item {
        Some(item) => Ok(Json(item)),
        None => Err(AppError::NotFound("${name} not found".to_string())),
    }
}

/// Update a ${nameLower}
pub async fn update_${nameLower}(
    State(service): State<Arc<${name}Service>>,
    Path(id): Path<i32>,
    Json(payload): Json<Update${name}Request>,
) -> Result<impl IntoResponse, AppError> {
    let item = service.update(id, payload).await?;
    Ok(Json(item))
}

/// Delete a ${nameLower}
pub async fn delete_${nameLower}(
    State(service): State<Arc<${name}Service>>,
    Path(id): Path<i32>,
) -> Result<impl IntoResponse, AppError> {
    service.delete(id).await?;
    Ok(StatusCode::NO_CONTENT)
}

/// Configure routes for ${nameLower}
pub fn configure_routes() -> axum::Router<Arc<${name}Service>> {
    use axum::routing::{get, post, put, delete};

    axum::Router::new()
        .route("/${nameLower}s", get(list_${nameLower}s).post(create_${nameLower}))
        .route("/${nameLower}s/:id", get(get_${nameLower}).put(update_${nameLower}).delete(delete_${nameLower}))
}
`;
        }

        // Default: Actix-web
        return `use actix_web::{web, HttpResponse, Result};
use serde::{Deserialize, Serialize};
use std::sync::Arc;

use crate::models::${nameLower}::{${name}, Create${name}Request, Update${name}Request};
use crate::services::${nameLower}_service::${name}Service;
use crate::error::AppError;

#[derive(Debug, Deserialize)]
pub struct ListParams {
    page: Option<i32>,
    limit: Option<i32>,
}

/// List all ${nameLower}s
/// GET /${nameLower}s
pub async fn list_${nameLower}s(
    service: web::Data<Arc<${name}Service>>,
    query: web::Query<ListParams>,
) -> Result<HttpResponse, AppError> {
    let page = query.page.unwrap_or(1);
    let limit = query.limit.unwrap_or(10);

    let items = service.find_all(page, limit).await?;
    Ok(HttpResponse::Ok().json(items))
}

/// Create a new ${nameLower}
/// POST /${nameLower}s
pub async fn create_${nameLower}(
    service: web::Data<Arc<${name}Service>>,
    payload: web::Json<Create${name}Request>,
) -> Result<HttpResponse, AppError> {
    let item = service.create(payload.into_inner()).await?;
    Ok(HttpResponse::Created().json(item))
}

/// Get a ${nameLower} by ID
/// GET /${nameLower}s/{id}
pub async fn get_${nameLower}(
    service: web::Data<Arc<${name}Service>>,
    path: web::Path<i32>,
) -> Result<HttpResponse, AppError> {
    let id = path.into_inner();
    let item = service.find_by_id(id).await?;

    match item {
        Some(item) => Ok(HttpResponse::Ok().json(item)),
        None => Err(AppError::NotFound("${name} not found".to_string())),
    }
}

/// Update a ${nameLower}
/// PUT /${nameLower}s/{id}
pub async fn update_${nameLower}(
    service: web::Data<Arc<${name}Service>>,
    path: web::Path<i32>,
    payload: web::Json<Update${name}Request>,
) -> Result<HttpResponse, AppError> {
    let id = path.into_inner();
    let item = service.update(id, payload.into_inner()).await?;
    Ok(HttpResponse::Ok().json(item))
}

/// Delete a ${nameLower}
/// DELETE /${nameLower}s/{id}
pub async fn delete_${nameLower}(
    service: web::Data<Arc<${name}Service>>,
    path: web::Path<i32>,
) -> Result<HttpResponse, AppError> {
    let id = path.into_inner();
    service.delete(id).await?;
    Ok(HttpResponse::NoContent().finish())
}

/// Configure routes for ${nameLower}
pub fn configure_routes(cfg: &mut web::ServiceConfig) {
    cfg.service(
        web::scope("/${nameLower}s")
            .route("", web::get().to(list_${nameLower}s))
            .route("", web::post().to(create_${nameLower}))
            .route("/{id}", web::get().to(get_${nameLower}))
            .route("/{id}", web::put().to(update_${nameLower}))
            .route("/{id}", web::delete().to(delete_${nameLower}))
    );
}
`;
    }

    _rustModelTemplate(name, options) {
        const nameLower = name.toLowerCase();
        return `use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use sqlx::FromRow;
use validator::Validate;

/// ${name} entity
#[derive(Debug, Clone, Serialize, Deserialize, FromRow)]
pub struct ${name} {
    pub id: i32,
    pub name: String,
    pub description: Option<String>,
    pub is_active: bool,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

/// Request body for creating a ${nameLower}
#[derive(Debug, Deserialize, Validate)]
pub struct Create${name}Request {
    #[validate(length(min = 1, max = 255))]
    pub name: String,
    pub description: Option<String>,
    #[serde(default = "default_active")]
    pub is_active: bool,
}

fn default_active() -> bool {
    true
}

/// Request body for updating a ${nameLower}
#[derive(Debug, Deserialize, Validate)]
pub struct Update${name}Request {
    #[validate(length(min = 1, max = 255))]
    pub name: Option<String>,
    pub description: Option<String>,
    pub is_active: Option<bool>,
}

/// Response for a ${nameLower}
#[derive(Debug, Serialize)]
pub struct ${name}Response {
    pub id: i32,
    pub name: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub description: Option<String>,
    pub is_active: bool,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

impl From<${name}> for ${name}Response {
    fn from(model: ${name}) -> Self {
        Self {
            id: model.id,
            name: model.name,
            description: model.description,
            is_active: model.is_active,
            created_at: model.created_at,
            updated_at: model.updated_at,
        }
    }
}

/// Paginated list response
#[derive(Debug, Serialize)]
pub struct List${name}Response {
    pub items: Vec<${name}Response>,
    pub total: i64,
    pub page: i32,
    pub per_page: i32,
    pub total_pages: i32,
}

impl ${name} {
    /// Create a new ${name} from request
    pub fn new(req: Create${name}Request) -> Self {
        let now = Utc::now();
        Self {
            id: 0, // Will be set by database
            name: req.name,
            description: req.description,
            is_active: req.is_active,
            created_at: now,
            updated_at: now,
        }
    }

    /// Update ${name} from request
    pub fn update(&mut self, req: Update${name}Request) {
        if let Some(name) = req.name {
            self.name = name;
        }
        if let Some(description) = req.description {
            self.description = Some(description);
        }
        if let Some(is_active) = req.is_active {
            self.is_active = is_active;
        }
        self.updated_at = Utc::now();
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn test_create_${nameLower}() {
        let req = Create${name}Request {
            name: "Test".to_string(),
            description: Some("Description".to_string()),
            is_active: true,
        };

        let model = ${name}::new(req);
        assert_eq!(model.name, "Test");
        assert_eq!(model.description, Some("Description".to_string()));
        assert!(model.is_active);
    }

    #[test]
    fn test_update_${nameLower}() {
        let mut model = ${name}::new(Create${name}Request {
            name: "Original".to_string(),
            description: None,
            is_active: true,
        });

        model.update(Update${name}Request {
            name: Some("Updated".to_string()),
            description: None,
            is_active: Some(false),
        });

        assert_eq!(model.name, "Updated");
        assert!(!model.is_active);
    }
}
`;
    }

    _fastapiRouterTemplate(name, options) {
        const nameLower = name.toLowerCase();
        return `from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List

from app.db.connection import get_db
from app.core.auth import get_current_user
from app.models.user import User
from .schemas import ${name}Create, ${name}Update, ${name}Response

router = APIRouter(prefix="/${nameLower}s", tags=["${nameLower}s"])


@router.get("/", response_model=List[${name}Response])
async def list_${nameLower}s(
    skip: int = 0,
    limit: int = 100,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """List all ${nameLower}s with pagination."""
    # Implementation here
    pass


@router.post("/", response_model=${name}Response, status_code=status.HTTP_201_CREATED)
async def create_${nameLower}(
    data: ${name}Create,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Create a new ${nameLower}."""
    # Implementation here
    pass


@router.get("/{${nameLower}_id}", response_model=${name}Response)
async def get_${nameLower}(
    ${nameLower}_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Get a specific ${nameLower} by ID."""
    # Implementation here
    pass


@router.put("/{${nameLower}_id}", response_model=${name}Response)
async def update_${nameLower}(
    ${nameLower}_id: int,
    data: ${name}Update,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Update a ${nameLower}."""
    # Implementation here
    pass


@router.delete("/{${nameLower}_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_${nameLower}(
    ${nameLower}_id: int,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    """Delete a ${nameLower}."""
    # Implementation here
    pass
`;
    }

    _fastapiModelTemplate(name, options) {
        return `from pydantic import BaseModel, Field
from datetime import datetime
from typing import Optional


class ${name}Base(BaseModel):
    """Base schema for ${name}."""
    name: str = Field(..., min_length=1, max_length=255)
    description: Optional[str] = None
    is_active: bool = True


class ${name}Create(${name}Base):
    """Schema for creating a ${name}."""
    pass


class ${name}Update(BaseModel):
    """Schema for updating a ${name}."""
    name: Optional[str] = Field(None, min_length=1, max_length=255)
    description: Optional[str] = None
    is_active: Optional[bool] = None


class ${name}Response(${name}Base):
    """Schema for ${name} response."""
    id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
`;
    }

    _expressRouterTemplate(name, options) {
        const nameLower = name.toLowerCase();
        return `import { Router, Request, Response, NextFunction } from 'express';
import { body, param, query, validationResult } from 'express-validator';
import { ${name}Service } from '../services/${nameLower}.service';
import { authMiddleware } from '../middleware/auth';

const router = Router();
const ${nameLower}Service = new ${name}Service();

// Validation middleware
const validate = (req: Request, res: Response, next: NextFunction) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    return res.status(400).json({ errors: errors.array() });
  }
  next();
};

// GET /${nameLower}s
router.get('/',
  authMiddleware,
  [
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 })
  ],
  validate,
  async (req: Request, res: Response) => {
    try {
      const { page = 1, limit = 10 } = req.query;
      const result = await ${nameLower}Service.findAll(Number(page), Number(limit));
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// POST /${nameLower}s
router.post('/',
  authMiddleware,
  [
    body('name').notEmpty().trim().isLength({ max: 255 }),
    body('description').optional().trim()
  ],
  validate,
  async (req: Request, res: Response) => {
    try {
      const result = await ${nameLower}Service.create(req.body);
      res.status(201).json(result);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

// GET /${nameLower}s/:id
router.get('/:id',
  authMiddleware,
  [param('id').isInt()],
  validate,
  async (req: Request, res: Response) => {
    try {
      const result = await ${nameLower}Service.findById(Number(req.params.id));
      if (!result) {
        return res.status(404).json({ error: 'Not found' });
      }
      res.json(result);
    } catch (error) {
      res.status(500).json({ error: 'Internal server error' });
    }
  }
);

export default router;
`;
    }

    _prismaModelTemplate(name, options) {
        const nameLower = name.toLowerCase();
        return `model ${name} {
  id          Int      @id @default(autoincrement())
  name        String   @db.VarChar(255)
  description String?  @db.Text
  isActive    Boolean  @default(true) @map("is_active")
  createdAt   DateTime @default(now()) @map("created_at")
  updatedAt   DateTime @updatedAt @map("updated_at")

  // Relations
  // userId Int  @map("user_id")
  // user   User @relation(fields: [userId], references: [id])

  @@map("${nameLower}s")
}
`;
    }

    _dockerComposeTemplate(name, options) {
        return `version: '3.8'

services:
  app:
    build:
      context: .
      dockerfile: Dockerfile
    ports:
      - "\${APP_PORT:-3000}:3000"
    environment:
      - NODE_ENV=\${NODE_ENV:-development}
      - DATABASE_URL=postgresql://\${DB_USER}:\${DB_PASSWORD}@db:5432/\${DB_NAME}
      - REDIS_URL=redis://redis:6379
    depends_on:
      - db
      - redis
    volumes:
      - .:/app
      - /app/node_modules
    restart: unless-stopped

  db:
    image: postgres:15-alpine
    environment:
      POSTGRES_USER: \${DB_USER:-postgres}
      POSTGRES_PASSWORD: \${DB_PASSWORD:-postgres}
      POSTGRES_DB: \${DB_NAME:-app}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "\${DB_PORT:-5432}:5432"
    restart: unless-stopped

  redis:
    image: redis:7-alpine
    volumes:
      - redis_data:/data
    ports:
      - "\${REDIS_PORT:-6379}:6379"
    restart: unless-stopped

volumes:
  postgres_data:
  redis_data:
`;
    }

    _getFilename(type, name) {
        const filenames = {
            'react-component': `${name}.tsx`,
            'react-hook': `use${name}.ts`,
            'vue-component': `${name}.vue`,
            'vue-composable': `use${name}.ts`,
            'fastapi-router': `${name.toLowerCase()}_router.py`,
            'fastapi-model': `${name.toLowerCase()}_schemas.py`,
            'express-router': `${name.toLowerCase()}.routes.ts`,
            'go-handler': `${name.toLowerCase()}_handler.go`,
            'go-model': `${name.toLowerCase()}.go`,
            'rust-handler': `${name.toLowerCase()}_handler.rs`,
            'rust-model': `${name.toLowerCase()}.rs`,
            'prisma-model': `schema.prisma (append)`,
            'docker-compose': `docker-compose.yml`
        };
        return filenames[type] || `${name}.txt`;
    }

    _getInstructions(type, name) {
        const instructions = {
            'react-component': `Place in src/components/${name}/${name}.tsx`,
            'react-hook': `Place in src/hooks/use${name}.ts`,
            'vue-component': `Place in src/components/${name}.vue`,
            'vue-composable': `Place in src/composables/use${name}.ts`,
            'fastapi-router': `Place in app/api/routes/${name.toLowerCase()}.py and register in app/api/__init__.py`,
            'fastapi-model': `Place in app/schemas/${name.toLowerCase()}.py`,
            'express-router': `Place in src/routes/${name.toLowerCase()}.routes.ts and register in app.ts`,
            'go-handler': `Place in internal/handlers/${name.toLowerCase()}_handler.go and register routes in main.go`,
            'go-model': `Place in internal/models/${name.toLowerCase()}.go`,
            'rust-handler': `Place in src/handlers/${name.toLowerCase()}.rs and add mod to handlers/mod.rs`,
            'rust-model': `Place in src/models/${name.toLowerCase()}.rs and add mod to models/mod.rs`,
            'prisma-model': `Add to prisma/schema.prisma and run npx prisma migrate dev`,
            'docker-compose': `Place in project root and run docker-compose up -d`
        };
        return instructions[type] || 'Place in appropriate directory';
    }

    _findLine(code, search) {
        const lines = code.split('\n');
        for (let i = 0; i < lines.length; i++) {
            if (lines[i].includes(search)) return i + 1;
        }
        return null;
    }

    _generateOpenApiSpec(endpoints) {
        const paths = {};
        for (const ep of endpoints) {
            const path = ep.path || '/unknown';
            const method = (ep.method || 'get').toLowerCase();
            if (!paths[path]) paths[path] = {};
            paths[path][method] = {
                summary: ep.summary || '',
                description: ep.description || '',
                tags: ep.tags || [],
                responses: {
                    '200': { description: 'Successful response' }
                }
            };
        }
        return {
            openapi: '3.0.0',
            info: { title: 'API Documentation', version: '1.0.0' },
            paths
        };
    }

    _generateMarkdownDocs(endpoints) {
        let md = '# API Documentation\n\n';
        for (const ep of endpoints) {
            md += `## ${ep.method?.toUpperCase() || 'GET'} ${ep.path || '/unknown'}\n\n`;
            md += `${ep.description || 'No description'}\n\n`;
            if (ep.params) {
                md += '### Parameters\n\n';
                for (const p of ep.params) {
                    md += `- **${p.name}** (${p.type}): ${p.description}\n`;
                }
                md += '\n';
            }
        }
        return { markdown: md };
    }

    _generatePrismaSchema(tables) {
        let schema = '';
        for (const table of tables) {
            schema += `model ${table.name} {\n`;
            for (const col of table.columns || []) {
                schema += `  ${col.name} ${col.type}${col.optional ? '?' : ''}\n`;
            }
            schema += '}\n\n';
        }
        return { schema };
    }

    _generateSqlAlchemyModels(tables) {
        let code = `from sqlalchemy import Column, Integer, String, DateTime, Boolean, ForeignKey
from sqlalchemy.orm import relationship
from app.db.base import Base

`;
        for (const table of tables) {
            code += `class ${table.name}(Base):\n`;
            code += `    __tablename__ = "${table.name.toLowerCase()}s"\n\n`;
            for (const col of table.columns || []) {
                const sqlType = this._pythonToSqlAlchemyType(col.type);
                code += `    ${col.name} = Column(${sqlType})\n`;
            }
            code += '\n';
        }
        return { code };
    }

    _pythonToSqlAlchemyType(type) {
        const mapping = {
            'int': 'Integer',
            'str': 'String(255)',
            'bool': 'Boolean',
            'datetime': 'DateTime'
        };
        return mapping[type] || 'String(255)';
    }
}

module.exports = FullStackDevSkill;
