import { useState } from 'react';
import { type PartId, formatPrice, parts, phone, services } from './catalog';
import { Icon } from './icons';
import { media } from './media';

export default function Teardown({ onEstimate }: { onEstimate: (part: PartId) => void }) {
  const [active, setActive] = useState<PartId>();
  const [hovered, setHovered] = useState<PartId>();
  const selection = phone.faults.find(fault => fault.id === active);
  const description = services.find(service => service.id === active)?.description;

  function closePanel() {
    if (!active) return;
    document.getElementById('part-' + active)?.focus();
    setActive(undefined);
  }

  return (
    <div className="teardown" role="group" aria-label="Разбор iPhone 15 Pro" onKeyDown={event => {
      if (event.key === 'Escape' && active) {
        event.stopPropagation();
        closePanel();
      }
    }}>
      <div className="teardown-stage">
        <div className="teardown-heading">
          <span>Разбор устройства</span>
          <strong>iPhone 15 Pro</strong>
        </div>

        <svg className="teardown-guides" viewBox="0 0 760 535" preserveAspectRatio="none" fill="none" aria-hidden="true">
          <path d="M56 433 706 262M66 340 689 172M204 493 693 365" strokeDasharray="2 6" />
          <path d="M43 477h664m-664-4v8m664-8v8" />
        </svg>

        {parts.map(({ id, name }, index) => {
          const number = String(index + 1).padStart(2, '0');
          return (
            <button type="button" className={'teardown-part teardown-part--' + id}
              key={id} id={'part-' + id} aria-label={number + ' ' + name} aria-pressed={active === id}
              aria-controls={active === id ? 'part-panel' : undefined}
              onMouseEnter={() => setHovered(id)} onMouseLeave={() => setHovered(undefined)}
              onFocus={() => setHovered(id)} onBlur={() => setHovered(undefined)}
              onClick={() => setActive(current => current === id ? undefined : id)}>
              <img src={media(id)} alt="" draggable="false" fetchPriority={id === 'display' || id === 'body' ? 'high' : 'auto'}/>
              <span className="part-hit" aria-hidden="true"/>
              <span className="part-marker">
                <span className="part-number">{number}</span>{' '}
                {hovered === id && <span className="part-tooltip" aria-hidden="true">{name}</span>}
              </span>
            </button>
          );
        })}
      </div>

      <div className="teardown-foot">
        <span><i aria-hidden="true"/>Выберите деталь</span>
        <span>05 компонентов</span>
      </div>

      {selection && active && (
        <div className="part-panel" id="part-panel">
          <button type="button" className="part-close" aria-label="Закрыть сведения о детали" onClick={closePanel}><Icon name="close" size={19}/></button>
          <strong>{selection.name}</strong>
          <p>{description}.</p>
          <p className="part-price"><b>от {formatPrice(selection.price)}</b><span>{selection.time}</span></p>
          <small>Демонстрационная оценка</small>
          <button type="button" className="part-estimate" onClick={() => onEstimate(active)}>В калькулятор <Icon name="arrow" size={16}/></button>
        </div>
      )}
      <div className="sr-only" role="status">{selection && `${selection.name}. ${description}. Демонстрационная оценка от ${formatPrice(selection.price)}. ${selection.time}.`}</div>
    </div>
  );
}
