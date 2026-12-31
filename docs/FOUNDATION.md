# Foundation Idea: AI-Powered Automotive Parts Discovery Platform

**Project Type:** Software Engineering Capstone Project  
**Status:** Foundation / Initial Architecture  
**Deployment:** Local Kubernetes Cluster  
**Architecture:** Distributed Microservices, Event-Driven Architecture & AI Agents

> Esta es la visión original. El alcance y las fuentes cambiaron el 2026-12-30: ante una diferencia, manda
> [`architecture/ADR.md`](architecture/ADR.md). La sección 10 ya refleja las fases vigentes.

---

## 1. Project Overview

El proyecto consiste en desarrollar una plataforma inteligente de búsqueda, identificación, comparación y verificación de repuestos automotrices mediante un agente de inteligencia artificial.

La plataforma permitirá a los usuarios encontrar repuestos utilizando información de su vehículo, descripciones en lenguaje natural o fotografías. Además, ofrecerá asistencia mecánica básica, comparaciones comerciales y verificación de compatibilidad respaldada por fuentes de información.

El sistema se diseñará desde cero utilizando una arquitectura distribuida basada en microservicios, desplegada sobre Kubernetes y administrada mediante Helm.

El propósito académico no será únicamente desarrollar una aplicación funcional, sino demostrar la implementación de conceptos avanzados de ingeniería de software.

## 2. Project Objectives

### Functional Objectives

1. Facilitar la búsqueda de repuestos según las características del vehículo.
2. Identificar posibles repuestos mediante fotografías y lenguaje natural.
3. Comparar precios, disponibilidad, proveedores y condiciones de adquisición.
4. Verificar la compatibilidad de repuestos utilizando información estructurada.
5. Proporcionar asistencia mecánica mediante un agente conversacional especializado.
6. Permitir administrar vehículos, repuestos guardados, favoritos e historial de conversaciones.
7. Compartir información verificable de repuestos con otras personas.

### Technical Objectives

1. Diseñar microservicios independientes siguiendo principios de Domain-Driven Design.
2. Implementar comunicación síncrona y asíncrona entre servicios.
3. Utilizar Kubernetes para la orquestación de contenedores.
4. Administrar configuraciones y despliegues mediante Helm.
5. Implementar despliegues progresivos Canary con mecanismos de rollback.
6. Incorporar observabilidad distribuida, métricas, logs y trazas.
7. Evaluar resiliencia, escalabilidad, disponibilidad y tolerancia a fallos.
8. Integrar un agente de IA con herramientas externas y Retrieval-Augmented Generation (RAG).

---

## 3. Core User Stories

### Automotive Discovery

- Como usuario, quiero buscar repuestos utilizando la información disponible de mi vehículo y el nombre de la pieza.
- Como usuario, quiero identificar un repuesto a partir de una fotografía.
- Como usuario, quiero comparar precios, tiempos y facilidad de adquisición.
- Como usuario, quiero verificar si una pieza es compatible con mi vehículo.
- Como usuario, quiero filtrar resultados por marcas y proveedores específicos.

### Personalization

- Administrar información personal y credenciales.
- Registrar y editar vehículos.
- Guardar y eliminar repuestos.
- Administrar marcas y proveedores favoritos.
- Consultar conversaciones anteriores.
- Compartir información de repuestos mediante enlaces.

### AI Assistance

- Consultar síntomas y problemas automotrices en lenguaje natural.
- Recibir explicaciones mecánicas comprensibles para usuarios no especializados.
- Identificar posibles componentes relacionados con una falla.
- Obtener recomendaciones de piezas que podrían necesitar revisión.

La IA no sustituirá una inspección mecánica profesional ni afirmará compatibilidad sin evidencia suficiente.

---

## 4. Information Sources Strategy

Se utilizará una estrategia híbrida de adquisición de información.

| Fuente | Propósito | Estado |
| --- | --- | --- |
| NHTSA vPIC | Identificación de vehículos y decodificación VIN | API y descarga oficial disponibles |
| eBay Browse API | Búsqueda comercial, precios y compatibilidad | Sandbox disponible; acceso productivo sujeto a aprobación |
| eBay MCP | Integración de herramientas de eBay con agentes | MCP oficial documentado |
| Catálogo local | Datos estructurados de repuestos y compatibilidad | Por construir |
| Documentación técnica | Conocimiento mecánico para RAG | Fuentes y licencias pendientes |
| Amazon | Fuente comercial complementaria | Acceso adecuado no confirmado |

### Data Acquisition Principles

- Priorizar APIs oficiales y fuentes con permisos de utilización claros.
- No depender exclusivamente de scraping.
- Registrar procedencia y fecha de consulta.
- Separar datos confirmados de inferencias generadas por IA.
- Mantener adaptadores independientes para proveedores externos.
- Permitir respuestas parciales cuando una fuente no esté disponible.
- No asumir que la identificación del vehículo garantiza compatibilidad de piezas.

### Local Catalog

El catálogo local almacenará un conjunto inicial de repuestos, números OEM, referencias alternativas, categorías y relaciones de compatibilidad documentadas.

Este catálogo funcionará como respaldo para desarrollo, pruebas automatizadas y demostraciones reproducibles, sin depender permanentemente de servicios externos.

---

## 5. System Architecture

### Architectural Style

- Microservices Architecture
- Domain-Driven Design
- Event-Driven Architecture
- Decentralized Choreography
- API Gateway Pattern
- Database per Service
- AI Agent Tool Orchestration

### Frontend

**Technology:** Next.js, React, TypeScript.

Responsabilidades:

- Interfaz conversacional.
- Búsqueda y comparación de repuestos.
- Gestión de vehículos.
- Administración del perfil.
- Favoritos y repuestos guardados.
- Visualización de compatibilidad y evidencia.

### API Gateway

**Proposed Technology:** Kong Gateway.

Responsabilidades:

- Enrutamiento HTTP.
- Autenticación y autorización de solicitudes.
- Rate limiting.
- Centralización de políticas de acceso.
- Integración con observabilidad.

El Gateway no contendrá lógica de negocio ni coordinará transacciones distribuidas.

### Backend Microservices

| Service | Responsibilities | Owned Data |
| --- | --- | --- |
| Identity Service | Autenticación, registro, recuperación de contraseña, perfiles y sesiones | Users, Credentials, Sessions |
| Vehicle Service | Administración de vehículos, VIN y características | Vehicles, VehicleSpecifications |
| Catalog Service | Catálogo de piezas y verificación de compatibilidad | Parts, OEMReferences, FitmentRecords |
| Marketplace Service | Consulta de ofertas, proveedores, marcas y comparación comercial | Suppliers, Brands, Offers, PriceSnapshots |
| AI Service | Agente conversacional, identificación visual, RAG y coordinación de herramientas | Conversations, Messages, AgentRuns, Evidence |
| User Library Service | Repuestos guardados, favoritos y recursos compartidos | SavedParts, FavoriteBrands, FavoriteSuppliers, ShareLinks |

Cada servicio será propietario de sus datos. Las relaciones entre dominios se representarán mediante identificadores y contratos de comunicación, evitando consultas directas a bases de datos ajenas.

---

## 6. Event-Driven Architecture

### Communication Strategy

Se utilizarán dos mecanismos complementarios:

#### Synchronous Communication

HTTP/REST para consultas que requieren respuestas inmediatas, como obtener vehículos, buscar piezas y consultar ofertas.

#### Asynchronous Communication

Eventos de dominio para comunicar cambios relevantes sin acoplar directamente a los microservicios.

### Event Broker

**Initial Selection:** RabbitMQ.

RabbitMQ distribuirá mensajes mediante exchanges, routing keys y colas independientes para los consumidores.

Se utilizará un modelo de coreografía descentralizada: cada microservicio publica eventos de su dominio y los consumidores reaccionan según sus responsabilidades.

### Initial Event Contracts

| Event | Producer | Potential Consumer |
| --- | --- | --- |
| `vehicle.created.v1` | Vehicle Service | User Library / AI |
| `vehicle.updated.v1` | Vehicle Service | AI / Catalog |
| `part.saved.v1` | User Library Service | AI |
| `offer.updated.v1` | Marketplace Service | User Library |
| `agent.run.completed.v1` | AI Service | Observability / Analytics |

Estos contratos son candidatos iniciales. Solo se implementarán cuando exista una necesidad real de procesamiento asíncrono.

### Event Reliability

- Transactional Outbox para publicación confiable.
- Consumidores idempotentes.
- Acknowledgments y políticas de reintentos.
- Dead Letter Queues.
- Versionado de eventos.
- Correlation IDs y trazabilidad.
- Manejo de eventos duplicados y procesamiento fuera de orden.

### Sidecar Strategy

Los sidecars son una decisión independiente del Event Broker.

Se evaluarán dos alternativas:

1. **RabbitMQ + NestJS:** integración directa con el broker.
2. **RabbitMQ + Dapr:** abstracción Pub/Sub mediante sidecars.

Un service mesh basado en Envoy o Istio podría añadirse para gestionar tráfico entre servicios, seguridad y telemetría. No reemplazaría al broker de eventos.

La implementación inicial priorizará RabbitMQ directamente, evitando introducir complejidad adicional sin un objetivo de evaluación definido.

---

## 7. AI Agent Architecture

El AI Service funcionará como coordinador de herramientas especializadas.

### Agent Capabilities

#### Part Discovery

Interpretar consultas, normalizar nombres de piezas y buscar candidatos.

#### Visual Identification

Analizar fotografías y generar hipótesis sobre la pieza mostrada.

#### Compatibility Verification

Consultar datos estructurados y referencias de aplicación.

#### Commercial Comparison

Solicitar ofertas al Marketplace Service y comparar precio, disponibilidad y costos conocidos.

#### Mechanical Assistance

Utilizar RAG para explicar síntomas, componentes y posibles causas.

### AI Tools

- `get_vehicle_details`
- `search_parts_catalog`
- `verify_part_compatibility`
- `search_marketplace_offers`
- `compare_offers`
- `retrieve_mechanical_knowledge`

El agente podrá coordinar varias herramientas durante una consulta, pero los servicios especializados mantendrán la autoridad sobre sus propios datos.

### Compatibility Classification

Los resultados deberán clasificarse como:

- **Verified Compatible:** compatibilidad respaldada por evidencia específica.
- **Potentially Compatible:** existen coincidencias, pero faltan atributos o confirmaciones.
- **Not Verified:** información insuficiente.
- **Incompatible:** existe evidencia explícita de incompatibilidad.

Cada resultado deberá incluir, cuando corresponda, fuente, número de pieza, vehículo evaluado y limitaciones.

---

## 8. Infrastructure & Deployment

### Core Technology Stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js |
| Backend | NestJS / TypeScript |
| Containers | Docker |
| Orchestration | Kubernetes |
| Daily Development | Docker Compose |
| Local Cluster | kind |
| Package Management | Helm |
| API Gateway | Kong |
| Message Broker | RabbitMQ |
| Relational Storage | PostgreSQL |
| Vector Search | pgvector |
| Cache | Redis |
| Object Storage | MinIO |
| Progressive Delivery | Argo Rollouts |
| Telemetry | OpenTelemetry |
| Metrics | Prometheus / Grafana |
| Distributed Tracing | Jaeger |

### Environments

#### Development

- Configuraciones simplificadas.
- Datos de prueba.
- Menor consumo de recursos.
- Iteración rápida.

#### Production Simulation

- Configuraciones más cercanas a producción.
- Réplicas de servicios críticos.
- Health checks.
- Límites de recursos.
- Despliegues canary.
- Pruebas de resiliencia.

El desarrollo diario usará Docker Compose. La simulación de producción correrá en un clúster local de kind,
administrada mediante Helm.

### Canary Deployment

Argo Rollouts permitirá liberar progresivamente nuevas versiones.

Ejemplo:

1. 5% del tráfico a la nueva versión.
2. Evaluación de errores y latencia.
3. Incremento al 25%.
4. Incremento al 50%.
5. Promoción al 100% o rollback.

La distribución real dependerá de la integración de Argo Rollouts con el controlador de tráfico elegido.

---

## 9. Quality Attributes & Evaluation

El proyecto evaluará tanto la calidad funcional como el comportamiento de la arquitectura distribuida.

| Attribute | Evaluation |
| --- | --- |
| Reliability | Recuperación ante caídas de servicios |
| Resilience | Timeouts, retries, circuit breakers |
| Scalability | Pruebas de carga y réplicas |
| Observability | Trazas, métricas y logs correlacionados |
| Deployment Safety | Canary releases y rollback |
| Data Consistency | Entrega de eventos e idempotencia |
| AI Accuracy | Exactitud de identificación y compatibilidad |
| Traceability | Evidencia y procedencia de resultados |

Se definirán métricas cuantitativas y escenarios de prueba antes de implementar las optimizaciones.

---

## 10. Development Scope

### Phase 1: Design and Foundations

- Diagramas entidad relación, de flujo, C4 y de nube simulada.
- Documento formal de arquitectura, marca y SEO.
- Aplicaciones creadas, cada una funcionando de forma independiente, con CI/CD.

### Phase 2: Accounts and Vehicles

- Registro, inicio de sesión, recuperación de contraseña y perfil.
- Gestión de vehículos.
- Kong, RabbitMQ, Outbox e idempotencia.

### Phase 3: Catalog

- Importación de catálogos de filtros y después de frenos.
- Búsqueda por nombre, código o descripción, compatibilidad y equivalencias.

### Phase 4: Offers and Library

- Enlaces a tiendas en línea mediante un buscador.
- Repuestos guardados.

### Phase 5: Agent and Landing

- Agente conversacional con herramientas e historial.
- Página de presentación.

### Phase 6: Production Simulation

- Kubernetes con Helm y observabilidad.
- Actualización canary con vuelta atrás. Cierra el MVP.

### After the MVP

- Fotografías, luces, tiendas nacionales, WhatsApp, precios, enlaces compartidos y asistencia mecánica.

---

## 11. Architectural Decisions & Open Questions

### Initial Decisions

- Arquitectura de microservicios.
- Frontend Next.js.
- Backend NestJS.
- Kubernetes local y Helm.
- API Gateway independiente.
- RabbitMQ como broker inicial.
- PostgreSQL como almacenamiento relacional.
- Separación entre catálogo de piezas y ofertas comerciales.
- Agente de IA con herramientas estructuradas.
- Canary deployments y observabilidad.

### Pending Validation

- Acceso real autorizado a eBay Browse API.
- Licencias y cobertura de documentación mecánica.
- Disponibilidad de catálogos OEM gratuitos.
- Modelo de IA y costos de inferencia.
- Necesidad real de Dapr o service mesh.
- Estrategia de CI/CD local.
- Alcance geográfico inicial y proveedores de El Salvador.
- Requisitos de hardware para simular producción.

---

## 12. Project Vision

Construir una plataforma inteligente que simplifique la búsqueda de repuestos automotrices mediante información verificable, asistencia conversacional y comparación comercial.

Desde la perspectiva de ingeniería, demostrar cómo una aplicación asistida por IA puede diseñarse, desplegarse y evaluarse como un sistema distribuido robusto, observable y mantenible.

**Core Principle:** AI assists discovery. Structured data supports verification. Distributed architecture ensures reliability.

---

## 13. Official Technical References

- NHTSA Vehicle API: <https://vpic.nhtsa.dot.gov/api/Home/Index>
- NHTSA Database Downloads: <https://vpic.nhtsa.dot.gov/downloads/>
- eBay Browse API: <https://developer.ebay.com/develop/api/buy/browse_api>
- eBay MCP: <https://developer.ebay.com/develop/guides/buy/ebay-apis-mcp-server-agentic-ai-assistant>
- eBay API Requirements: <https://developer.ebay.com/api-docs/buy/static/buy-requirements.html>

**Document Status:** Initial foundation. Architectural choices may evolve following feasibility tests and implementation evidence.
