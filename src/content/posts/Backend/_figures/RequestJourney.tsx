import { Flow, Sequence } from "#src/components/figures/index.tsx";
import type { FigureInputs } from "#src/figures/inputs.ts";

const curriculum = {
    playback: "trace",
    nodes: [
        { id: "build", label: "구현", sub: "API", x: 0, y: 0.5 },
        { id: "explain", label: "원리", sub: "시스템", x: 1 / 3, y: 0.5 },
        { id: "operate", label: "운영", sub: "배포", x: 2 / 3, y: 0.5 },
        { id: "decide", label: "설계", sub: "판단", x: 1, y: 0.5 },
    ],
    edges: [
        { from: "build", to: "explain", rate: 1 },
        { from: "explain", to: "operate", rate: 1 },
        { from: "operate", to: "decide", rate: 1 },
    ],
} satisfies FigureInputs["flow"];

const requestPath = {
    playback: "trace",
    nodes: [
        { id: "client", label: "브라우저", sub: "요청", x: 0, y: 0.1 },
        { id: "proxy", label: "프록시", sub: "TLS 종료", x: 1, y: 0.1 },
        { id: "api", label: "앱 서버", sub: "업무 규칙", x: 1, y: 0.9 },
        { id: "db", label: "DB", sub: "상품", x: 0, y: 0.9 },
    ],
    edges: [
        { from: "client", to: "proxy", rate: 1, label: "HTTPS" },
        { from: "proxy", to: "api", rate: 1 },
        { from: "api", to: "db", rate: 1, label: "상품 조회" },
    ],
} satisfies FigureInputs["flow"];

const connection = {
    playback: "trace",
    nodes: [
        { id: "dns", label: "DNS", sub: "이름 확인", x: 0, y: 0.5 },
        { id: "tcp", label: "TCP", sub: "연결", x: 1 / 3, y: 0.5 },
        { id: "tls", label: "TLS", sub: "암호화", x: 2 / 3, y: 0.5 },
        { id: "http", label: "HTTP", sub: "요청·응답", x: 1, y: 0.5 },
    ],
    edges: [
        { from: "dns", to: "tcp", rate: 1 },
        { from: "tcp", to: "tls", rate: 1 },
        { from: "tls", to: "http", rate: 1 },
    ],
} satisfies FigureInputs["flow"];

const productRead = {
    actors: [
        { id: "client", label: "브라우저" },
        { id: "api", label: "앱 서버", sub: "Node.js" },
        { id: "data", label: "배열", sub: "메모리" },
    ],
    messages: [
        { from: "client", to: "api", label: "상품 목록", latency: 0.06 },
        { from: "api", to: "data", label: "조회", latency: 0.06, gap: 1 },
        { from: "data", to: "api", label: "상품 데이터", latency: 0.06, gap: 1, tone: "muted" },
        { from: "api", to: "client", label: "200 + JSON", latency: 0.06, gap: 1, tone: "muted" },
    ],
} satisfies FigureInputs["sequence"];

export function CurriculumPath() {
    return (
        <Flow
            props={curriculum}
            height={136}
            label="API 구현, 시스템 원리, 배포와 운영, 설계 판단으로 이어지는 학습 순서."
        />
    );
}

export function RequestPath() {
    return (
        <Flow
            props={requestPath}
            height={188}
            label="브라우저에서 프록시, 앱 서버, 데이터베이스로 이어지는 상품 조회 요청 경로. 응답은 반대 방향으로 돌아옵니다."
        />
    );
}

export function ConnectionSetup() {
    return (
        <Flow
            props={connection}
            height={136}
            label="새 HTTPS·HTTP/1.1 연결에서 이름 확인, TCP 연결, TLS 협상, HTTP 교환으로 이어지는 순서."
        />
    );
}

export function ProductReadSequence() {
    return (
        <Sequence
            props={productRead}
            height={300}
            label="브라우저가 상품 목록을 요청하면 앱 서버가 메모리 배열을 조회하고 상품 데이터와 200 응답을 반환합니다. 앱 서버와 배열은 같은 프로세스 안에 있습니다."
        />
    );
}
