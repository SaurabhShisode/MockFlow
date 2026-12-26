import type { MockDraft } from '../lib/types';

const TEMPLATES: { id: string; title: string; data: MockDraft }[] = [
    {
        id: 'users-crud',
        title: 'Users CRUD',
        data: {
            path: '/mock/users',
            method: 'POST',
            status: 200,
            response: JSON.stringify([
                { id: 1, name: "John Doe", email: "john@example.com", role: "admin" },
                { id: 2, name: "Jane Smith", email: "jane@example.com", role: "user" }
            ], null, 2),
            delay: 0,
            isDynamic: true,
        }
    },
    {
        id: 'auth-login',
        title: 'Login',
        data: {
            path: '/mock/auth/login',
            method: 'POST',
            status: 200,
            response: JSON.stringify({
                token: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
                user: { id: 1, name: "John Doe", email: "john@example.com" },
                expiresIn: "24h"
            }, null, 2),
            delay: 300,
            isDynamic: false,
        }
    },
    {
        id: 'products',
        title: 'Products',
        data: {
            path: '/mock/products',
            method: 'GET',
            status: 200,
            response: JSON.stringify([
                { id: 1, name: "Wireless Headphones", price: 59.99, category: "Electronics", inStock: true },
                { id: 2, name: "Running Shoes", price: 89.99, category: "Sports", inStock: true },
                { id: 3, name: "Coffee Maker", price: 129.99, category: "Home", inStock: false }
            ], null, 2),
            delay: 0,
            isDynamic: true,
        }
    },
    {
        id: 'comments',
        title: 'Comments',
        data: {
            path: '/mock/comments',
            method: 'GET',
            status: 200,
            response: JSON.stringify([
                { id: 1, author: "Alice", text: "Great article!", createdAt: "2025-01-15T10:30:00Z", likes: 5 },
                { id: 2, author: "Bob", text: "Thanks for sharing", createdAt: "2025-01-15T11:00:00Z", likes: 2 }
            ], null, 2),
            delay: 0,
            isDynamic: true,
        }
    },
    {
        id: 'todos',
        title: 'Todos',
        data: {
            path: '/mock/todos',
            method: 'GET',
            status: 200,
            response: JSON.stringify([
                { id: 1, title: "Buy groceries", completed: false, priority: "high" },
                { id: 2, title: "Write tests", completed: true, priority: "medium" },
                { id: 3, title: "Deploy app", completed: false, priority: "high" }
            ], null, 2),
            delay: 0,
            isDynamic: true,
        }
    },
];

/** One-click starting points for a new endpoint. */
const MockTemplates = ({ onApply }: { onApply: (draft: MockDraft) => void }) => (
    <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1 text-sm text-muted">Start from</span>
        {TEMPLATES.map(t => (
            <button key={t.id} type="button" className="btn btn-line min-h-9 px-3 text-sm" onClick={() => onApply(t.data)}>{t.title}</button>
        ))}
    </div>
);

export default MockTemplates;
