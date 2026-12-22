import { Component, type ReactNode } from 'react';

type Props = { children: ReactNode } & (
  | { area: 'sidebar' }
  | { area: 'workspace' | 'settings'; zh: boolean }
);

// Keep the fallback independent of panel styles, stores and notification data.
export class PanelBoundary extends Component<Props, { failure: string | null }> {
  state: { failure: string | null } = { failure: null };

  static getDerivedStateFromError(error: unknown) {
    return { failure: error instanceof TypeError ? 'TypeError' : error instanceof ReferenceError ? 'ReferenceError' : error instanceof RangeError ? 'RangeError' : 'Error' };
  }

  componentDidCatch(error: Error) {
    console.error(`[Teamwork:${this.props.area}]`, error);
  }

  render() {
    if (!this.state.failure) return this.props.children;
    if (this.props.area === 'sidebar') return <strong aria-hidden="true">T</strong>;
    const { area, zh } = this.props;
    const title = area === 'workspace' ? (zh ? '团队工作台' : 'Teamwork workspace') : (zh ? 'Teamwork 设置' : 'Teamwork settings');
    return <section role="alert" style={{ margin: 'auto', padding: 24, maxWidth: 480, lineHeight: 1.6, overflow: 'auto' }}>
      <strong style={{ fontSize: 16 }}>{zh ? `${title}暂时无法显示` : `Could not display ${title}`}</strong>
      <p>{zh ? '请重试。如果问题持续出现，请将下方错误信息和复现步骤反馈给管理员。' : 'Try again. If this continues, send the error below and steps to reproduce it to your administrator.'}</p>
      <p><code>Teamwork / {area} / {this.state.failure}</code></p>
      <button type="button" style={{ cursor: 'pointer', padding: '6px 14px', borderRadius: 6, border: '1px solid currentColor', color: 'inherit', background: 'transparent' }} onClick={() => this.setState({ failure: null })}>{zh ? '重试' : 'Try again'}</button>
    </section>;
  }
}
