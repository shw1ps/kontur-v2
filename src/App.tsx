import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { adjustmentFor, devices, formatPrice, getBrands, phone, type CategoryId, type FaultId, type PartId } from './catalog';
import { Icon, Logo } from './icons';
import Teardown from './Teardown';
import Services from './Services';
import { media } from './media';

const navigation = [
  { href: '#devices', label: 'Устройства' },
  { href: '#services', label: 'Услуги' },
  { href: '#process', label: 'Как мы работаем' },
];

const stages = [
  { title: 'Диагностика', description: 'Проверяем устройство и определяем причину неисправности.' },
  { title: 'Согласование стоимости', description: 'Объясняем, что нужно сделать, и согласуем стоимость и срок.' },
  { title: 'Ремонт', description: 'Меняем детали или восстанавливаем повреждённые компоненты.' },
  { title: 'Проверка и выдача', description: 'Тестируем функции устройства и выдаём его с условиями гарантии.' },
];

const benefits = [
  { title: 'Смета до ремонта', description: 'Если после диагностики меняется объём работ, сначала согласуем новую стоимость.' },
  { title: 'Проверка устройства', description: 'После ремонта проверяем как заменённую деталь, так и связанные с ней функции.' },
  { title: 'Гарантия на работу', description: 'Фиксируем условия гарантии на выполненные работы и установленные детали.' },
];

const faq = [
  { question: 'От чего зависит стоимость ремонта?', answer: 'От модели, состояния устройства и нужных запчастей. Калькулятор показывает ориентир, а точную смету можно составить после диагностики.' },
  { question: 'Сколько времени занимает ремонт?', answer: 'Простая замена детали может занять несколько часов. Если нужно восстанавливать системную плату или ждать запчасть, на ремонт может уйти несколько дней.' },
  { question: 'Сохранятся ли мои данные?', answer: 'При замене экрана или аккумулятора данные обычно сохраняются. Перед ремонтом системной платы или восстановлением системы стоит сделать резервную копию, если устройство включается.' },
  { question: 'Что делать, если моей модели нет в списке?', answer: 'Укажите модель и опишите, что произошло, в форме индивидуальной заявки. Это демонстрационная форма, введённые данные остаются на странице.' },
  { question: 'Есть ли гарантия на ремонт?', answer: 'В этом демонстрационном сценарии срок гарантии зависит от вида работ и запчастей. Условия фиксируются при выдаче устройства.' },
];

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="eyebrow"><span aria-hidden="true"/>{children}</p>;
}

function goTo(id: string) {
  const section = document.getElementById(id);
  if (!section) return;
  if (window.location.hash !== '#' + id) window.history.pushState(null, '', '#' + id);
  section.focus({ preventScroll: true });
  section.scrollIntoView({ block: 'start' });
}

function App() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [category, setCategory] = useState<CategoryId | ''>('');
  const [brand, setBrand] = useState('');
  const [model, setModel] = useState('');
  const [faultId, setFaultId] = useState<FaultId | ''>('');
  const [requestDevice, setRequestDevice] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [contactError, setContactError] = useState('');
  const device = devices.find(item => item.id === category);
  const models = device?.models.filter(item => item.brand === brand);
  const selectedModel = models?.find(item => item.name === model);
  const fault = device?.faults.find(item => item.id === faultId);
  const missingModel = model === 'other' || brand === 'other';
  const estimate = selectedModel && fault ? adjustmentFor(fault, selectedModel.adjustment) : undefined;

  useEffect(() => {
    if (!window.IntersectionObserver) return;
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in-view');
        observer.unobserve(entry.target);
      });
    }, { threshold: .12 });
    document.querySelectorAll('[data-reveal]').forEach(element => observer.observe(element));
    return () => observer.disconnect();
  }, []);

  function selectCategory(next: CategoryId) {
    if (category === next) return;
    setCategory(next);
    setBrand('');
    setModel('');
    setFaultId('');
  }

  function showCategory(next: CategoryId) {
    selectCategory(next);
    goTo('calculator');
  }

  function selectBrand(next: string) {
    setBrand(next);
    setModel('');
    if (model || next === 'other') setFaultId('');
  }

  function selectModel(next: string) {
    setModel(next);
    if (!next || next === 'other') setFaultId('');
  }

  function showPartEstimate(part: PartId) {
    setCategory('phone');
    setBrand(phone.models[0].brand);
    setModel(phone.models[0].name);
    setFaultId(part);
    goTo('calculator');
  }

  function showService(service: FaultId) {
    const next = device?.faults.some(item => item.id === service)
      ? device
      : devices.find(item => item.faults.some(entry => entry.id === service));
    if (next) {
      if (next.id !== category || brand === 'other') setBrand('');
      if (next.id !== category || missingModel) setModel('');
      setCategory(next.id);
      setFaultId(service);
    }
    goTo('calculator');
  }

  function showRequest(forSelectedModel = false) {
    setRequestDevice(forSelectedModel ? selectedModel?.name ?? '' : '');
    setSubmitted(false);
    goTo('request');
  }

  function submitRequest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const fields = new FormData(form);
    const description = form.elements.namedItem('issue') as HTMLTextAreaElement;
    if (!description.value.trim()) {
      description.setCustomValidity('Опишите неисправность.');
      description.reportValidity();
      return;
    }
    const contact = String(fields.get('contact')).trim();
    const digits = contact.replace(/\D/g, '');
    const isPhone = /^\+?[\d\s().-]+$/.test(contact) && digits.length >= 10 && digits.length <= 15;
    const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(contact);
    if (!isPhone && !isEmail) {
      setContactError('Укажите телефон с кодом или адрес электронной почты.');
      setSubmitted(false);
      (form.elements.namedItem('contact') as HTMLInputElement).focus();
      return;
    }
    setContactError('');
    setSubmitted(true);
  }

  return (
    <>
      <a className="skip-link" href="#main">К основному содержимому</a>
      <header className="site-header" id="top" onKeyDown={event => {
        if (event.key === 'Escape' && menuOpen) {
          setMenuOpen(false);
          document.getElementById('menu-toggle')?.focus();
        }
      }}>
        <div className="shell header-layout">
          <a className="logo" href="#top" aria-label="Контур, на главную"><Logo/></a>
          <nav className={menuOpen ? 'main-nav main-nav--open' : 'main-nav'} id="main-nav" aria-label="Основное меню">
            {navigation.map(({ href, label }) => <a key={href} href={href} onClick={() => setMenuOpen(false)}>{label}</a>)}
            <a className="mobile-request" href="#request" onClick={() => setMenuOpen(false)}>Оставить заявку <Icon name="diagonal" size={16}/></a>
          </nav>
          <a className="button button-outline header-request" href="#request">Оставить заявку <Icon name="diagonal" size={16}/></a>
          <button type="button" className="menu-toggle" id="menu-toggle" aria-label={menuOpen ? 'Закрыть меню' : 'Открыть меню'} aria-controls="main-nav" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><Icon name={menuOpen ? 'close' : 'menu'} size={24}/></button>
        </div>
      </header>

      <main id="main" tabIndex={-1}>
        <section className="hero-band" aria-labelledby="hero-title">
          <div className="shell hero">
          <div className="hero-copy">
            <Eyebrow>Ремонт электроники</Eyebrow>
            <h1 id="hero-title">Возвращаем<br className="hero-break"/> вашу технику<br className="hero-break"/> <em>к жизни</em></h1>
            <p className="hero-description">Ремонт смартфонов, ноутбуков, планшетов и смарт-часов. Начинаем с диагностики и заранее согласуем стоимость.</p>
            <a className="button button-primary hero-cta" href="#calculator">Узнать стоимость ремонта <Icon name="arrow" size={21}/></a>
          </div>
          <Teardown onEstimate={showPartEstimate}/>
          </div>
        </section>

        <section className="shell devices section-space" id="devices" tabIndex={-1} aria-labelledby="devices-title">
          <div className="section-heading heading-with-aside">
            <div><Eyebrow>Устройства</Eyebrow><h2 id="devices-title">Что мы ремонтируем</h2></div>
            <p>Выберите устройство, чтобы посмотреть доступные модели и рассчитать стоимость.</p>
          </div>
          <div className="device-grid" data-reveal>
            {devices.map(item => <button className={'device-tile device-tile--' + item.id} key={item.id} type="button" onClick={() => showCategory(item.id)}>
              <img src={media(item.id + '-product')} alt="" loading="lazy" decoding="async" draggable="false"/>
              <div className="device-text"><strong>{item.name}</strong><span>{getBrands(item).join(', ')}</span></div>
              <span className="device-arrow"><Icon name="diagonal" size={23}/></span>
            </button>)}
          </div>
        </section>

        <section className="calculator dark-section" id="calculator" tabIndex={-1} aria-labelledby="calculator-title">
          <div className="shell calculator-layout section-space">
            <div className="calculator-intro">
              <Eyebrow>Калькулятор</Eyebrow>
              <h2 id="calculator-title">Сколько стоит ремонт?</h2>
              <p>Укажите модель и неисправность, чтобы получить ориентировочную цену и срок ремонта.</p>
              <p className="calculator-note">Цены демонстрационные. Точная стоимость зависит от результатов диагностики.</p>
            </div>
            <div className="calc-card">
              <div className="fields">
                <fieldset className="calc-categories">
                  <legend><span aria-hidden="true">01</span> Категория устройства</legend>
                  <div className="category-options">
                    {devices.map(item => <label key={item.id}>
                      <input type="radio" name="calc-category" value={item.id} checked={category === item.id} onChange={() => selectCategory(item.id)}/>
                      <span>{item.name}</span>
                    </label>)}
                  </div>
                </fieldset>
                <div className="calc-field">
                  <label htmlFor="calc-brand"><span aria-hidden="true">02</span> Производитель</label>
                  <span className="select-wrap"><select id="calc-brand" value={brand} disabled={!device} onChange={event => selectBrand(event.target.value)}>
                    <option value="">{device ? 'Выберите производителя' : 'Сначала выберите категорию'}</option>
                    {device && getBrands(device).map(item => <option key={item} value={item}>{item}</option>)}
                    {device && <option value="other">Моего производителя нет</option>}
                  </select><Icon name="chevron" size={18}/></span>
                </div>
                <div className="calc-field">
                  <label htmlFor="calc-model"><span aria-hidden="true">03</span> Модель</label>
                  <span className="select-wrap"><select id="calc-model" value={model} disabled={!models?.length} onChange={event => selectModel(event.target.value)}>
                    <option value="">{models?.length ? 'Выберите модель' : 'Сначала выберите производителя'}</option>
                    {models?.map(item => <option key={item.name} value={item.name}>{item.name}</option>)}
                    {Boolean(models?.length) && <option value="other">Моей модели нет</option>}
                  </select><Icon name="chevron" size={18}/></span>
                </div>
                <div className="calc-field">
                  <label htmlFor="calc-fault"><span aria-hidden="true">04</span> Неисправность или услуга</label>
                  <span className="select-wrap"><select id="calc-fault" value={selectedModel ? faultId : ''} disabled={!selectedModel} onChange={event => setFaultId(event.target.value as FaultId | '')}>
                    <option value="">{selectedModel ? 'Выберите работу' : 'Сначала выберите модель'}</option>
                    {device?.faults.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select><Icon name="chevron" size={18}/></span>
                </div>
              </div>
              <div className={estimate !== undefined ? 'calc-result calc-result--quote' : 'calc-result'}>
                <div role="status" className="calc-result-copy">
                  {estimate !== undefined && fault ? <><span>Демонстрационная оценка</span><strong>от {formatPrice(estimate)}</strong><span>Срок ремонта: {fault.time}</span></>
                  : missingModel ? <><strong className="calc-result-message">Уточним по вашей модели</strong><span>Укажите устройство и неисправность в заявке.</span></>
                  : <><strong className="calc-result-message">Стоимость ремонта</strong><span>Появится после выбора неисправности.</span></>}
                </div>
                {estimate !== undefined || missingModel ? <button className="button button-primary calc-cta" type="button" onClick={() => showRequest(estimate !== undefined)}>Оставить заявку <Icon name="arrow" size={18}/></button> : null}
              </div>
              {!missingModel && <button className="inline-button calc-other" type="button" onClick={() => showRequest()}>Моего устройства нет в списке <Icon name="diagonal" size={16}/></button>}
            </div>
          </div>
        </section>

        <section className="shell services section-space" id="services" tabIndex={-1} aria-labelledby="services-title">
          <div className="section-heading heading-with-aside">
            <div><Eyebrow>Услуги</Eyebrow><h2 id="services-title">Что можем починить</h2></div>
            <p>Выберите услугу, чтобы узнать, в каких случаях она нужна, и перейти к расчёту.</p>
          </div>
          <Services onEstimate={showService}/>
        </section>

        <section className="process dark-section" id="process" tabIndex={-1} aria-labelledby="process-title">
          <div className="shell section-space">
            <div className="process-lead">
              <div><Eyebrow>Процесс ремонта</Eyebrow><h2 id="process-title">От диагностики<br className="desktop-break"/> до выдачи</h2></div>
              <figure className="process-image" data-reveal>
                <img src={media('process')} alt="Паяльник и инструменты над печатной платой" loading="lazy" decoding="async" width="1080" height="800"/>
                <figcaption>Работа с печатной платой</figcaption>
              </figure>
            </div>
            <ol className="process-list" role="list" data-reveal>
              {stages.map((stage, index) => <li key={stage.title}>
                <span className="step-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                <div><h3>{stage.title}</h3><p>{stage.description}</p></div>
              </li>)}
            </ol>
          </div>
        </section>

        <section className="shell benefits section-space" aria-labelledby="benefits-title">
          <figure className="benefit-image" data-reveal>
            <img src={media('macro')} alt="Микросхемы и выводы на плате крупным планом" loading="lazy" decoding="async" width="1150" height="769"/>
          </figure>
          <div className="benefit-content">
            <div className="section-heading"><Eyebrow>Условия ремонта</Eyebrow><h2 id="benefits-title">Что важно знать заранее</h2></div>
            <div className="benefit-grid">
              {benefits.map(benefit => <div key={benefit.title} className="benefit"><h3>{benefit.title}</h3><p>{benefit.description}</p></div>)}
            </div>
          </div>
        </section>

        <section className="faq" id="faq" tabIndex={-1} aria-labelledby="faq-title">
          <div className="shell faq-layout section-space">
            <div><Eyebrow>FAQ</Eyebrow><h2 id="faq-title">Частые<br className="desktop-break"/> вопросы</h2></div>
            <div className="faq-list" data-reveal>
              {faq.map(item => <details key={item.question} name="repair-faq">
                <summary>{item.question}<Icon name="plus" size={23}/></summary><p>{item.answer}</p>
              </details>)}
            </div>
          </div>
        </section>

        <section className="request dark-section" id="request" tabIndex={-1} aria-labelledby="request-title">
          <div className="shell request-layout section-space">
            <div>
              <Eyebrow>Индивидуальная заявка</Eyebrow>
              <h2 id="request-title">Расскажите, что случилось</h2>
              <p>Укажите модель и опишите неисправность. Форма подойдёт и для устройств, которых нет в калькуляторе.</p>
            </div>
            <form className="request-form" onSubmit={submitRequest} onChange={() => { if (submitted) setSubmitted(false); }}>
              <div className="request-fields">
                <label>Имя<input name="name" autoComplete="name" maxLength={70} pattern={String.raw`.*\S.*`} placeholder="Как к вам обращаться" required/></label>
                <label>Телефон или почта<input name="contact" autoComplete="on" maxLength={100} placeholder="+7 900 000-00-00" required aria-invalid={Boolean(contactError)} aria-describedby={contactError ? 'contact-error' : undefined} onChange={() => setContactError('')}/></label>
              </div>
              {contactError && <p className="contact-error" id="contact-error" role="alert">{contactError}</p>}
              <label>Модель устройства<input name="device" value={requestDevice} onChange={event => setRequestDevice(event.target.value)} maxLength={100} pattern={String.raw`.*\S.*`} placeholder="Например, iPhone 15 Pro" required/></label>
              <label>Описание неисправности<textarea name="issue" rows={3} maxLength={1000} onInput={event => event.currentTarget.setCustomValidity('')} placeholder="Например, экран перестал реагировать на касания" required/></label>
              <div className="request-submit">
                <button className="button button-primary" type="submit">Проверить заявку <Icon name="arrow" size={20}/></button>
                <small>Демо-форма. Для проверки используйте вымышленные контакты.</small>
              </div>
              <div className={submitted ? 'form-status form-status--visible' : 'form-status'} role="status">
                {submitted && <><Icon name="check" size={21}/><span>Заявка заполнена. Данные остались на этой странице.</span></>}
              </div>
            </form>
          </div>
        </section>
      </main>

      <footer className="site-footer dark-section">
        <div className="shell">
          <div className="footer-main">
            <div><a className="logo footer-logo" href="#top" aria-label="Контур, к началу страницы"><Logo/></a><p>Сервисный центр по ремонту электроники.</p></div>
            <nav aria-label="Навигация в подвале">
              <a href="#devices">Устройства</a><a href="#calculator">Калькулятор</a><a href="#faq">Частые вопросы</a>
            </nav>
            <a className="back-top" href="#top">Наверх <Icon name="diagonal" size={19}/></a>
          </div>
          <div className="footer-note"><p>«Контур» · Демонстрационный проект</p><a href={import.meta.env.BASE_URL + 'media/credits.txt'}>Источники изображений и лицензии</a></div>
        </div>
      </footer>
    </>
  );
}

export default App;
