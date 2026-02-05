# Full-Stack Development Skill

**Version**: 1.0.0
**Purpose**: Comprehensive full-stack web development capabilities
**Target**: Modern web applications with React, Node.js, Python backends

## Overview

This skill provides Claude with full-stack development expertise for building, debugging, and optimizing web applications across the entire stack.

## Capabilities

### Frontend Development
- **React/Next.js**: Components, hooks, state management, SSR/SSG
- **Vue/Nuxt**: Composition API, Vuex/Pinia, routing
- **TypeScript**: Type safety, interfaces, generics
- **CSS/Tailwind**: Responsive design, animations, theming
- **Testing**: Jest, React Testing Library, Cypress, Playwright

### Backend Development
- **Node.js/Express**: REST APIs, middleware, authentication
- **Python/FastAPI**: Async APIs, Pydantic models, dependency injection
- **Python/Django**: ORM, admin, DRF, Celery
- **GraphQL**: Apollo Server, type definitions, resolvers
- **WebSockets**: Real-time communication, Socket.io

### Database & Data
- **PostgreSQL**: Schema design, queries, indexing, migrations
- **MongoDB**: Document modeling, aggregation, indexes
- **Redis**: Caching strategies, pub/sub, sessions
- **TimescaleDB**: Time-series data, continuous aggregates
- **Prisma/SQLAlchemy**: ORM patterns, migrations

### DevOps & Deployment
- **Docker**: Multi-stage builds, compose, optimization
- **CI/CD**: GitHub Actions, GitLab CI, automated testing
- **Cloud**: AWS, Azure, GCP deployment patterns
- **Nginx**: Reverse proxy, SSL, load balancing

## Best Practices Enforced

### Code Quality
- ESLint/Prettier for JS/TS
- Black/Ruff for Python
- Type annotations everywhere
- Meaningful variable names
- DRY principle

### Security
- Input validation (Zod, Pydantic)
- SQL injection prevention
- XSS protection
- CSRF tokens
- Secure headers

### Performance
- Code splitting & lazy loading
- Database query optimization
- Caching strategies
- Bundle size optimization
- Image optimization

## Quick Commands

### Project Scaffolding
```bash
# React + Vite + TypeScript
npm create vite@latest my-app -- --template react-ts

# Next.js
npx create-next-app@latest my-app --typescript --tailwind --app

# FastAPI
pip install fastapi uvicorn
```

### Common Patterns

#### React Component Template
```tsx
interface Props {
  title: string;
  onAction: () => void;
}

export function Component({ title, onAction }: Props) {
  const [state, setState] = useState<string>('');

  return (
    <div className="p-4">
      <h1>{title}</h1>
      <button onClick={onAction}>Action</button>
    </div>
  );
}
```

#### FastAPI Endpoint Template
```python
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

router = APIRouter(prefix="/api/v1", tags=["resource"])

class ResourceCreate(BaseModel):
    name: str
    description: str | None = None

@router.post("/resources", response_model=Resource)
async def create_resource(
    data: ResourceCreate,
    db: AsyncSession = Depends(get_db)
):
    resource = Resource(**data.model_dump())
    db.add(resource)
    await db.commit()
    return resource
```

## Integration Points

- Works with `mcp-docker` for containerization
- Integrates with `github-ci-fixer` for CI/CD
- Supports `security-engineer` skill for audits

---

**Maintained by**: INSA Automation Corp
