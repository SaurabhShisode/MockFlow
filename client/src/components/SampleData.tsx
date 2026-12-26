import { useMemo, useState } from 'react';
import { Dices } from 'lucide-react';
import { highlightJson, pretty } from '../lib/json';
import Modal from './ui/Modal';

const FIRST_NAMES = ['James', 'Emma', 'Liam', 'Olivia', 'Noah', 'Ava', 'Ethan', 'Sophia', 'Mason', 'Isabella', 'Lucas', 'Mia', 'Alexander', 'Charlotte', 'Benjamin', 'Amelia', 'Daniel', 'Harper', 'Henry', 'Evelyn'];
const LAST_NAMES = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Rodriguez', 'Martinez', 'Hernandez', 'Lopez', 'Gonzalez', 'Wilson', 'Anderson', 'Thomas', 'Taylor', 'Moore', 'Jackson', 'Martin'];
const DOMAINS = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'protonmail.com'];
const CITIES = ['New York', 'London', 'Tokyo', 'Paris', 'Berlin', 'Sydney', 'Toronto', 'Mumbai', 'Dubai', 'Singapore', 'Los Angeles', 'Chicago', 'San Francisco', 'Seattle', 'Austin'];
const COLORS = ['Red', 'Blue', 'Green', 'Black', 'White', 'Silver', 'Gold', 'Navy', 'Teal', 'Coral'];
const CATEGORIES = ['Electronics', 'Clothing', 'Books', 'Home & Garden', 'Sports', 'Toys', 'Health', 'Automotive', 'Food', 'Art'];
const ADJECTIVES = ['Premium', 'Classic', 'Ultra', 'Pro', 'Elite', 'Slim', 'Smart', 'Eco', 'Max', 'Lite'];
const PRODUCT_NOUNS = ['Headphones', 'Watch', 'Laptop', 'Camera', 'Speaker', 'Keyboard', 'Mouse', 'Monitor', 'Tablet', 'Phone'];
const STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'];
const COMMENT_TEXT = [
    'This is really great, love it!',
    'Could be better, but overall decent.',
    'Amazing quality, highly recommend.',
    'Not what I expected, returning it.',
    'Five stars, will buy again!',
    'Fast shipping and great packaging.',
    'Works perfectly for my needs.',
    'Good value for the price.',
    'The best purchase I made this year.',
    'Exceeded my expectations!'
];
const BLOG_TITLES = [
    'Getting Started with React',
    '10 Tips for Better CSS',
    'Understanding REST APIs',
    'The Future of Web Development',
    'Building Scalable Applications',
    'DevOps Best Practices',
    'Introduction to TypeScript',
    'State Management Patterns',
    'Performance Optimization Guide',
    'Testing Strategies for Modern Apps'
];

const rand = <T,>(arr: T[]) => arr[Math.floor(Math.random() * arr.length)];
const randInt = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;
const randDate = () => {
    const d = new Date(Date.now() - randInt(0, 365 * 24 * 60 * 60 * 1000));
    return d.toISOString();
};
const uuid = () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
});

type PresetKey = 'users' | 'products' | 'orders' | 'comments' | 'posts';

const PRESETS: { key: PresetKey; label: string; desc: string }[] = [
    { key: 'users', label: 'Users', desc: 'Name, email, role, city' },
    { key: 'products', label: 'Products', desc: 'Name, price, category, stock' },
    { key: 'orders', label: 'Orders', desc: 'Customer, total, status' },
    { key: 'comments', label: 'Comments', desc: 'Author, text, rating' },
    { key: 'posts', label: 'Blog posts', desc: 'Title, excerpt, tags' },
];

const generateItem = (type: PresetKey) => {
    const first = rand(FIRST_NAMES);
    const last = rand(LAST_NAMES);

    switch (type) {
        case 'users':
            return {
                id: uuid(),
                firstName: first,
                lastName: last,
                email: `${first.toLowerCase()}.${last.toLowerCase()}@${rand(DOMAINS)}`,
                avatar: `https://i.pravatar.cc/150?u=${first}${last}`,
                age: randInt(18, 65),
                city: rand(CITIES),
                role: rand(['admin', 'user', 'editor', 'viewer']),
                isActive: Math.random() > 0.3,
                createdAt: randDate(),
            };
        case 'products':
            return {
                id: uuid(),
                name: `${rand(ADJECTIVES)} ${rand(PRODUCT_NOUNS)}`,
                price: parseFloat((Math.random() * 500 + 9.99).toFixed(2)),
                currency: 'USD',
                category: rand(CATEGORIES),
                color: rand(COLORS),
                inStock: randInt(0, 500),
                rating: parseFloat((Math.random() * 2 + 3).toFixed(1)),
                image: `https://picsum.photos/seed/${randInt(1, 1000)}/200`,
                createdAt: randDate(),
            };
        case 'orders':
            return {
                id: uuid(),
                customer: `${first} ${last}`,
                email: `${first.toLowerCase()}@${rand(DOMAINS)}`,
                items: randInt(1, 5),
                total: parseFloat((Math.random() * 800 + 15).toFixed(2)),
                currency: 'USD',
                status: rand(STATUSES),
                shippingCity: rand(CITIES),
                createdAt: randDate(),
            };
        case 'comments':
            return {
                id: uuid(),
                author: `${first} ${last}`,
                avatar: `https://i.pravatar.cc/40?u=${first}`,
                text: rand(COMMENT_TEXT),
                rating: randInt(1, 5),
                likes: randInt(0, 200),
                createdAt: randDate(),
            };
        case 'posts':
            return {
                id: uuid(),
                title: rand(BLOG_TITLES),
                excerpt: `A comprehensive guide on ${rand(BLOG_TITLES).toLowerCase()} and best practices for developers.`,
                author: `${first} ${last}`,
                tags: [rand(CATEGORIES), rand(CATEGORIES)].filter((v, i, a) => a.indexOf(v) === i),
                readTime: `${randInt(3, 15)} min`,
                likes: randInt(10, 5000),
                publishedAt: randDate(),
            };
    }
};

interface SampleDataProps {
    onInsert: (json: string) => void;
    onClose: () => void;
}

/** Fills the response with random but believable records. */
const SampleData = ({ onInsert, onClose }: SampleDataProps) => {
    const [preset, setPreset] = useState<PresetKey>('users');
    const [amount, setAmount] = useState(5);
    const [roll, setRoll] = useState(0);
    // 50 records are made up front, so moving the slider adds or removes rows without changing the rest.
    const pool = useMemo(() => Array.from({ length: 50 }, () => generateItem(preset)), [preset, roll]);
    const json = pretty(pool.slice(0, amount));

    return (
        <Modal
            title="Fill with sample data"
            onClose={onClose}
            footer={
                <>
                    <button type="button" className="btn btn-quiet mr-auto" onClick={() => setRoll(n => n + 1)}><Dices size={17} aria-hidden="true" /> Shuffle</button>
                    <button type="button" className="btn btn-sign" onClick={() => { onInsert(json); onClose(); }}>Use this data</button>
                </>
            }
        >
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3" role="group" aria-label="Kind of record">
                {PRESETS.map(p => (
                    <button key={p.key} type="button" aria-pressed={preset === p.key} onClick={() => setPreset(p.key)}
                        className={`rounded-[4px] border p-3 text-left ${preset === p.key ? 'border-rail bg-rail-soft' : 'border-line hover:border-muted'}`}>
                        <span className="block font-semibold">{p.label}</span>
                        <span className="block text-sm text-ink-2">{p.desc}</span>
                    </button>
                ))}
            </div>
            <label className="label mt-5 flex justify-between" htmlFor="sample-amount">Records <span className="tabular-nums">{amount}</span></label>
            <input id="sample-amount" type="range" min={1} max={50} value={amount} onChange={e => setAmount(Number(e.target.value))} className="w-full cursor-pointer accent-[var(--rail)]" />
            <pre className="code mt-4 h-64" dangerouslySetInnerHTML={{ __html: highlightJson(json) }} />
        </Modal>
    );
};

export default SampleData;
