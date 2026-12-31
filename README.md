# MemoryVerse — all-in-one project

This project includes:
- Single-page neon MemoryVerse UI inspired by the provided screenshot
- Java Spring Boot API
- Multi-language execution API proxy to Piston
- Docker Compose for the web app and Piston service
- Animated Stack/Heap educational visualization and timeline

## Easiest launch on Mac
1. Install Docker Desktop and open it.
2. Extract this ZIP.
3. Double-click `start-memoryverse.command` (if macOS blocks it, right-click → Open), or run `docker compose up --build -d` in Terminal from this folder.
4. Open http://localhost:8080.

## Open in IntelliJ IDEA
1. IntelliJ → Open → choose the `MemoryVerse` folder containing `pom.xml`.
2. Set Project SDK to JDK 21.
3. Run `MemoryVerseApplication.java` to start the Spring Boot app at port 8080.
4. For code execution, Piston must separately be running at `http://localhost:2000`. The included `docker-compose.yml` provides the Piston service and app container. If running the app directly in IntelliJ while Piston runs in Docker, the default `PISTON_URL=http://localhost:2000` is correct. If using Docker Compose, the app automatically uses `http://piston:2000`.

## Multi-language runner
The UI offers Java, Python, C, C++, JavaScript, TypeScript, Go, Rust, PHP, Ruby, and Bash. Code execution goes to the Piston API and supports stdin/stdout/stderr. Actual language support depends on which runtimes are installed and available in the Piston instance. Piston images and runtime packaging may change; check `GET http://localhost:2000/api/v2/runtimes` to see installed runtimes. The configured runtime versions use `*` to select a compatible installed version.

## Important honest limitations
- This runs submitted programs through Piston; it is not safe to expose publicly without authentication, strict limits, rate limiting, and sandbox/network isolation.
- No service can run literally every language; only languages with installed compatible runtimes are available.
- The memory graph/Stack/Heap scene is an educational visualization. It does not yet derive real runtime memory state for arbitrary programs or every language. The sample Java trace uses illustrative addresses and sizes.
