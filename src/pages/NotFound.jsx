import { useNavigate } from 'react-router-dom';
import { Compass } from 'lucide-react';
import EmptyState from '../components/EmptyState.jsx';
import Button from '../components/Button.jsx';

export default function NotFound() {
  const nav = useNavigate();
  return (
    <EmptyState icon={Compass} title="Page not found" text="That page does not exist. Head back to the converter." action={<Button variant="primary" onClick={() => nav('/')}>Go to Convert</Button>} />
  );
}
