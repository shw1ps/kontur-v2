import { useState } from 'react';
import { services, type FaultId } from './catalog';
import { Icon } from './icons';
import { media } from './media';

export default function Services({ onEstimate }: { onEstimate: (id: FaultId) => void }) {
  const [activeId, setActiveId] = useState<FaultId>('display');
  const current = services.find(service => service.id === activeId)!;
  const isPhoto = activeId === 'cleaning';

  return (
    <div className="service-layout" data-reveal>
      <ul className="service-list">
        {services.map(service => (
          <li key={service.id}>
            <button className="service-row" type="button" aria-pressed={service.id === activeId} aria-controls="service-detail" onClick={() => setActiveId(service.id)}>
              <span>{service.title}</span><Icon name="diagonal" size={22}/>
            </button>
          </li>
        ))}
      </ul>
      <div className="service-detail" id="service-detail">
        <div className={'service-visual service-visual--' + activeId} key={activeId} aria-hidden="true">
          <img src={media(isPhoto ? 'workbench' : activeId)} alt="" decoding="async" loading="lazy"/>
        </div>
        <div className="service-detail-copy">
          <div role="status"><h3>{current.title}</h3><p>{current.description}.</p></div>
          <button className="button button-outline" type="button" onClick={() => onEstimate(activeId)}>Рассчитать <Icon name="arrow" size={19}/></button>
        </div>
      </div>
    </div>
  );
}
