import { BACKEND_URL } from "./config.ts";

export default function TestPage() {

    const testAPI = async () => {
            window.location.href = `${BACKEND_URL}/api/auth/discord`;
    }
    return (
        <div>
            <h1>Test Page</h1>
            <p>This is a test page for the frontend.</p>
            <button className="btn btn-primary" onClick={testAPI}>
                Click Me
            </button>
        </div>
    );
}