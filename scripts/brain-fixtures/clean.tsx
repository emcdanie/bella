// on system: BELLA parts and BELLA tokens only
import Button from '@bella/components/Button/Button';
import Card from '@bella/components/Card/Card';

export function Saved() {
  return (
    <Card>
      <div style={{ padding: 'var(--spacing-16)', gap: 'var(--spacing-8)', color: 'var(--color-content-default)' }}>
        <Button variant="primary" label="Save" />
      </div>
    </Card>
  );
}
