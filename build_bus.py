"""Build the BUS WASH content edition while keeping the reference layout proportions."""
from pathlib import Path
from html import escape
import json

ROOT=Path(__file__).resolve().parent
DIST=ROOT/'dist'
BRAND='BUS WASH'
AREA='의정부'
FONT='/bus-fonts.css'
ASSETS='/bus-assets/'
IMAGES={'wash':ASSETS+'bus-tour-wash.webp','interior':ASSETS+'bus-tour-interior.webp','fleet':ASSETS+'bus-tour-fleet.webp'}

def image(key,alt,cls='',eager=False):
    return f'<img class="{cls}" src="{IMAGES[key]}" alt="{alt}" width="1536" height="1024" loading="{"eager" if eager else "lazy"}">'

def icon(kind):
    paths={
      'bus':'<rect x="8" y="7" width="48" height="44" rx="9"/><path d="M8 32h48M19 51v6m26-6v6M20 17h24M32 17v15"/><circle cx="19" cy="42" r="3"/><circle cx="45" cy="42" r="3"/>',
      'calendar':'<rect x="9" y="12" width="46" height="44" rx="5"/><path d="M20 6v12M44 6v12M9 27h46m-32 13 7 7 13-14"/>',
      'clean':'<path d="m31 5-5 13-13 5 13 5 5 13 5-13 13-5-13-5-5-13ZM49 39l-3 8-8 3 8 3 3 8 3-8 8-3-8-3-3-8Z"/><path d="M7 43h16M15 35v16"/>',
      'check':'<rect x="13" y="10" width="38" height="48" rx="4"/><path d="M24 10V6h16v9H24M23 30l5 5 12-12M24 45h16"/>',
    }
    return f'<svg viewBox="0 0 64 64" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{paths[kind]}</svg>'

NAV=[('/17','이용요금'),('/27','정기계약'),('/28','진행절차')]
def header(route):
    links=[]
    for href,label in NAV:
        current=' aria-current="page"' if href==route else ''
        links.append(f'<a href="{href}"{current}>{label}</a>')
    quote_current=' aria-current="page"' if route=='/29' else ''
    contract_current=' aria-current="page"' if route=='/27' else ''
    return '<header class="site-header"><div class="header-inner"><a class="brand-logo" href="/" aria-label="logo 홈">logo</a><button class="menu-toggle" aria-label="메뉴 열기" aria-controls="main-navigation" aria-expanded="false"><span></span><span></span><span></span></button><nav id="main-navigation" class="main-navigation" aria-label="메인 메뉴">'+''.join(links)+'</nav><div class="header-actions"><a class="header-quote header-contract" href="/27"'+contract_current+'>계약문의</a><a class="header-quote" href="/29"'+quote_current+'>견적문의</a></div></div></header>'

def footer():
    return '''<footer class="site-footer"><div class="container footer-grid">
    <div><h2>BUS WASH</h2><p>버스 세차 대행 서비스</p><p>의정부의 버스를<br>깨끗하고 쾌적하게.</p><small>© BUS WASH. All rights reserved.</small></div>
    <div><h3>SERVICE AREA</h3><p>의정부</p><p>작업 장소와 현장 여건을 확인한 후<br>방문 가능 여부를 안내합니다.</p></div>
    <div><h3>INFORMATION</h3><a href="/21">버스 외부 세차</a><a href="/22">버스 실내 청소</a><a href="/27">운수회사 정기계약</a><a href="/17">이용요금 안내</a></div>
    <div><h3>CONTACT US</h3><p>차종, 대수, 희망 일정을 알려주세요.</p><a class="footer-contact" href="/29">전화 견적문의</a><small>사진은 서비스 이해를 돕기 위한<br>AI 생성 이미지입니다.</small></div>
    </div></footer>'''

def cta():
    return '<section class="consult-band"><div class="container"><div><p>버스 관리, 이제 함께 준비하세요.</p><h2>차종과 대수에 맞는 세차 상담</h2></div><a class="button light" href="/29">견적문의</a></div></section>'

def breadcrumb(label):
    return f'<div class="breadcrumb"><div class="container"><a href="/">Home</a>{"<span>/</span>"+escape(label) if label!="Home" else ""}</div></div>'

def section_title(title,description='',eyebrow=''):
    return f'<div class="section-title">{f"<p class=eyebrow>{eyebrow}</p>" if eyebrow else ""}<h2>{title}</h2>{f"<p>{description}</p>" if description else ""}</div>'

SERVICES=[
 ('/21','버스 외부 세차','차체부터 유리와 휠까지, 운행으로 쌓인 오염을 꼼꼼하게.','wash','외부 세차를 진행 중인 대형 버스'),
 ('/22','버스 실내 청소','좌석과 통로, 승객이 머무는 공간을 쾌적하게.','interior','버스 통로와 좌석 주변 청소'),
 ('/23','내·외부 통합 관리','외부 세차와 실내 청소를 한 번에 상담하세요.','wash','세차장에서 관리받는 버스'),
 ('/27','운수회사 정기계약','보유 대수와 운행 일정에 맞춰 관리 주기를 조율합니다.','fleet','차고지에 나란히 주차한 버스'),
 ('/29','차고지 방문 상담','작업 공간과 급·배수 등 현장 조건을 먼저 확인합니다.','fleet','버스 차고지의 작업 환경'),
 ('/29','대수별 맞춤 견적','버스 종류, 오염도, 작업 범위를 반영해 상담합니다.','interior','넓은 버스 객실과 통로'),
]
def service_cards():
    return '<div class="service-grid">'+''.join(f'<a class="service-card service-card-{i}" href="{url}">{image(key,alt)}<div><h3>{title}</h3><p>{body}</p></div></a>' for i,(url,title,body,key,alt) in enumerate(SERVICES))+'</div>'

def home():
    slides=[('wash','버스 세차','BUS WASH','의정부 / 외부 세차 / 실내 청소 / 정기 관리'),('interior','쾌적한 버스 실내','BUS WASH','좌석 주변 / 바닥 · 통로 / 창문 / 승하차 공간'),('fleet','운행에 맞춘 정기 관리','BUS WASH','관광 · 전세 / 통근 · 셔틀 / 학원 · 통학 / 운수회사')]
    hero='<section class="hero" aria-label="버스 세차 서비스 소개"><div class="hero-slides">'+''.join(f'<div class="hero-slide {"is-active" if i==0 else ""}" aria-hidden="{"false" if i==0 else "true"}">{image(key,heading,eager=i==0)}<div class="hero-overlay"></div><div class="hero-copy container"><p>{heading}</p><h1>{name}</h1><a class="hero-ribbon" href="/29">{ribbon}</a></div></div>' for i,(key,heading,name,ribbon) in enumerate(slides))+'</div><button class="hero-prev" aria-label="이전 배너"><span></span></button><button class="hero-next" aria-label="다음 배너"><span></span></button><div class="hero-dots">'+''.join(f'<button aria-label="{i+1}번 배너" aria-pressed="{"true" if i==0 else "false"}" class="{"is-active" if i==0 else ""}"></button>' for i in range(3))+'</div></section>'
    reasons=[
      ('버스에 맞춘 작업','차종과 차량 크기, 작업 범위를 확인합니다.','넓은 차체와 많은 좌석, 버스마다 다른 구조를 살피고 필요한 세차 범위를 함께 정합니다.','wash','버스 차체에 맞춰 외부 세차를 진행하는 모습'),
      ('일정부터 조율','운행 시간과 차고지 입고 일정을 고려합니다.','차량이 필요한 시간과 입고 가능한 일정을 먼저 확인하고, 운영 계획에 맞춰 작업을 준비합니다.','fleet','운행 일정을 기다리며 차고지에 주차한 버스들'),
      ('안팎으로 깔끔하게','외부 오염과 실내 사용 흔적을 관리합니다.','차체와 유리부터 좌석 주변, 통로와 바닥까지. 승객이 보고 머무는 공간을 함께 살펴봅니다.','interior','좌석과 통로를 꼼꼼하게 청소하는 버스 실내'),
      ('작업 후 함께 확인','합의한 작업 범위를 기준으로 마무리합니다.','작업한 부분과 차량 상태를 살펴보고, 다음 운행을 준비할 수 있도록 마무리 사항을 함께 확인합니다.','fleet','세차 후 차고지에 가지런히 정렬된 버스들'),
    ]
    why='<section class="reason-section"><div class="container">'+section_title('버스 세차 대행을 선택하는 이유','버스 운영에 필요한 세차를, 현장에 맞게.')+'<div class="reason-story">'+''.join(f'<article class="reason-row {"reverse" if i%2 else ""}"><div class="reason-copy"><h3>{title}</h3><p class="reason-lead">{lead}</p><p>{text}</p></div><figure class="reason-photo reason-photo-{i}">{image(key,alt)}</figure></article>' for i,(title,lead,text,key,alt) in enumerate(reasons))+'</div></div></section>'
    services='<section class="services-section container">'+section_title('버스를 위한 <strong>세차 대행 서비스</strong>','외부 세차, 실내 청소, 정기 관리까지 상담하세요.')+service_cards()+'</section>'
    targets=[('관광 · 전세버스','다음 운행을 위한 외관과 객실 정리'),('통근 · 셔틀버스','반복 운행에 맞춘 정기 세차 상담'),('학원 · 통학버스','매일 이용하는 실내 공간 관리'),('시내 · 마을버스','보유 차량과 운영 여건에 맞춘 관리')]
    types='<section class="types-section container">'+section_title('다양한 버스에 맞춘 관리','차량의 용도와 운영 방식에 따라 필요한 작업을 함께 정합니다.')+'<div class="type-grid">'+''.join(f'<article>{icon("bus")}<h3>{title}</h3><p>{desc}</p></article>' for title,desc in targets)+'</div></section>'
    region=f'''<section class="region-section">{image('fleet','의정부 버스 세차 서비스 안내')}<div class="region-overlay"></div><div class="container"><p class="eyebrow">SERVICE AREA</p><h2>의정부<br>버스가 있는 곳에서 상담하세요.</h2><p>차고지 위치, 작업 공간, 차량 대수를 확인하고<br>현장에 맞는 세차 방법과 일정을 조율합니다.</p><a class="button light" href="/29">방문 가능 여부 문의</a></div></section>'''

    return hero+why+services+types+region+cta()

def page_banner(title,subtitle,key='fleet'):
    return f'<section class="page-banner">{image(key,subtitle,eager=True)}<div class="banner-overlay"></div><div class="container"><p>BUS WASH · 의정부</p><h1>{title}</h1><p>{subtitle}</p></div></section>'+breadcrumb(title)

def detail_row(title,text,key,alt,reverse=False):
    return f'<section class="detail-row {"reverse" if reverse else ""}"><div>{image(key,alt)}</div><div><p class="eyebrow">BUS WASH SERVICE</p><h2>{title}</h2><p>{text}</p><a class="button outline" href="/29">전화 상담 안내</a></div></section>'

def steps(items):
    return '<ol class="step-list">'+''.join(f'<li><h3>{title}</h3><p>{text}</p></li>' for title,text in items)+'</ol>'

def table(headers,rows):
    return '<div class="table-scroll"><table><thead><tr>'+''.join(f'<th scope="col">{v}</th>' for v in headers)+'</tr></thead><tbody>'+''.join('<tr>'+''.join(f'<td>{v}</td>' for v in row)+'</tr>' for row in rows)+'</tbody></table></div>'

def exterior():
    process=[('차량과 작업 공간 확인','차체 상태와 오염 부위, 세척 시 주의할 부분을 먼저 확인합니다.'),('차체 외부 세정','현장 조건에 맞는 방식으로 넓은 차체와 외부 오염을 세정합니다.'),('유리 · 휠 주변 관리','전면과 측면 유리, 휠과 타이어 주변을 작업 범위에 따라 관리합니다.'),('마무리와 상태 확인','물기와 잔여 오염을 살펴보고 작업 공간을 정리합니다.')]
    return page_banner('버스 외부 세차','넓은 차체도, 유리와 휠 주변도 꼼꼼하게.','wash')+'<div class="container content-section">'+detail_row('다음 운행을 위한<br>깔끔한 첫인상.','운행으로 쌓인 먼지와 외부 오염을 관리합니다. 버스 차체 크기와 오염 상태, 도장 및 부착물의 상태를 확인한 후 세차 범위를 정합니다.','wash','버스 차체를 고압 세정하는 작업 예시')+section_title('외부 세차 진행 안내')+steps(process)+'<div class="notice"><p>도장 손상, 래핑·스티커, 특수 오염, 고소 작업이 필요한 부위는 사전 상담이 필요합니다.</p></div></div>'+cta()

def interior():
    process=[('객실 상태 확인','좌석 재질, 오염 상태, 분실물과 비치 물품 등을 먼저 확인합니다.'),('통로와 바닥 청소','발판, 통로와 바닥의 먼지 및 이물질을 정리합니다.'),('승객 접촉 부위 관리','좌석 주변과 팔걸이, 손잡이 등 합의된 부분을 청소합니다.'),('창문과 마무리 확인','실내 유리와 출입구를 확인하고 필요한 환기·건조 시간을 안내합니다.')]
    return page_banner('버스 실내 청소','승객이 머무는 공간을 더 쾌적하게.','interior')+'<div class="container content-section">'+detail_row('많은 사람이 이용하는 공간,<br>구석까지 살펴봅니다.','통로와 바닥, 좌석 주변, 실내 유리 등 버스 객실의 사용 흔적을 정리합니다. 좌석의 심한 얼룩이나 별도 세척은 재질과 오염도를 확인한 후 상담합니다.','interior','버스 객실 통로를 진공 청소하는 예시')+section_title('실내 청소 진행 안내')+steps(process)+'<div class="notice"><p>시트 탈거, 천장 세척, 특수 오염 제거 등은 기본 작업에 자동 포함되지 않으며 별도 협의가 필요합니다.</p></div></div>'+cta()

def combined():
    return page_banner('내·외부 통합 관리','외관부터 객실까지, 한 번에 상담하세요.','wash')+'<div class="container content-section">'+detail_row('안팎의 작업을<br>한 일정으로 조율합니다.','외부 세차와 실내 청소가 모두 필요할 때, 작업 범위와 차량 대수에 맞춰 순서를 조율합니다. 차량의 다음 운행 시점과 실내 건조·환기 시간을 함께 고려합니다.','wash','버스 통합 세차 서비스 예시')+table(['구분','상담할 작업 범위'],[['외부','차체 세정 · 외부 유리 · 휠 주변'],['실내','통로와 바닥 · 좌석 주변 · 손잡이 · 실내 유리'],['추가 작업','심한 오염, 시트 세척 등 차량 상태 확인 후 별도 협의'],['일정','차량 입고 · 작업 공간 · 다음 운행 시간 확인']])+'</div>'+cta()

def pricing():
    rows=[['소형 버스 · 미니버스','실내 청소 / 실외 세차 / 실내·실외 통합 관리','크기 · 대수 · 작업 범위별 상담'],['중형 버스','실내 청소 / 실외 세차 / 실내·실외 통합 관리','크기 · 대수 · 작업 범위별 상담'],['대형 버스','실내 청소 / 실외 세차 / 실내·실외 통합 관리','크기 · 대수 · 작업 범위별 상담']]
    cleaning=[['실내','통로 · 바닥 · 발판, 좌석 주변 · 팔걸이 · 손잡이, 실내 유리 청소'],['실외','차체 · 외부 유리 · 휠 · 타이어 세정']]
    finishing=[['유리','유막 제거 후 발수코팅'],['차체','유리막코팅 · 왁스 · 물왁스'],['타이어','타이어 광택제 도포']]
    factors=[('버스 크기와 규격','소형 · 중형 · 대형 등 차량 크기와 좌석 수를 확인합니다.'),('차량 대수','단일 차량과 여러 대 작업의 조건을 확인합니다.'),('작업 범위와 오염도','실내·실외 세차와 코팅 · 광택 작업 범위를 확인합니다.'),('장소와 희망 일정','의정부 내 위치와 현장 조건을 확인합니다.')]
    return page_banner('이용요금 안내','버스 크기와 실내·실외 작업 범위에 맞춰 견적을 안내합니다.')+'<div class="container content-section">'+section_title('버스 크기별 <strong>이용요금 안내</strong>','소형부터 대형까지, 차량 크기와 대수에 맞는 세차를 상담하세요.')+table(['대상 차량','작업 선택','견적 안내'],rows)+section_title('실내 · 실외 <strong>세차 범위</strong>','필요한 작업을 선택하거나 실내·실외 통합 관리로 이용하세요.')+table(['구분','작업 내용'],cleaning)+section_title('코팅 · 광택 <strong>마무리 관리</strong>','유리부터 차체와 타이어까지 관리해 드립니다.')+table(['작업 부위','제공 서비스'],finishing)+'<div class="notice"><h3>견적 전 알려주시면 좋아요.</h3><p>버스 크기와 대수, 차고지 위치, 필요한 실내·실외 작업과 코팅 · 광택 서비스, 희망 일정을 알려주세요. 최종 요금은 차량 상태와 선택한 작업 범위를 확인한 후 안내합니다.</p></div>'+steps(factors)+'</div>'+cta()

def regular():
    return page_banner('계약문의','전화로 문의해 주세요.','fleet').removesuffix(breadcrumb('계약문의'))+'<div class="container content-section quote-phone"><h2>계약문의</h2><a href="tel:00000000000" aria-label="전화 문의 000-0000-0000">000-0000-0000</a></div>'

def procedure():
    process=[('상담 내용 준비','버스 종류, 대수, 의정부 내 작업 장소와 희망 일정을 알려주세요.'),('현장 조건과 범위 확인','외부·실내 작업 범위, 오염 상태, 급·배수와 공간 등 필요한 조건을 확인합니다.'),('견적과 일정 협의','작업 비용과 소요 일정, 추가 작업 여부를 함께 조율합니다.'),('세차와 마무리 확인','합의한 범위에 따라 작업하고 차량 상태와 주변 정리를 확인합니다.')]
    return page_banner('서비스 진행절차','문의부터 마무리까지, 먼저 확인하고 함께 정합니다.','wash')+'<div class="container content-section">'+section_title('이렇게 진행합니다.','현장과 차량 상태에 맞춰 무리 없이 준비합니다.')+steps(process)+'<section class="faq"><h2>상담 전 자주 묻는 내용</h2><details><summary>어느 지역에서 상담할 수 있나요?</summary><p>서비스 지역은 의정부로 한정됩니다. 정확한 위치와 현장 조건에 따라 방문 가능 여부를 확인합니다.</p></details><details><summary>차고지에서 바로 작업할 수 있나요?</summary><p>작업 공간, 급·배수, 차량 진입과 작업 시간 등을 확인한 후 방문 및 작업 방식을 협의합니다.</p></details><details><summary>운행 전후 시간에도 가능한가요?</summary><p>희망 시간과 입고 일정을 알려주시면 작업 가능 일정과 건조·환기 시간을 함께 상담합니다.</p></details><details><summary>가격은 어떻게 정해지나요?</summary><p>차종과 대수, 오염 상태, 작업 범위, 현장 조건, 정기 계약 여부를 확인한 후 견적을 안내합니다.</p></details></section></div>'+cta()

def quote():
    return page_banner('견적문의','전화로 문의해 주세요.','fleet').removesuffix(breadcrumb('견적문의'))+'<div class="container content-section quote-phone"><h2>견적문의</h2><a href="tel:00000000000" aria-label="전화 문의 000-0000-0000">000-0000-0000</a></div>'

PAGES={
 '/':('index.html','버스 세차 대행',home),
 '/17':('17.html','이용요금 안내',pricing),
 '/21':('21.html','버스 외부 세차',exterior),
 '/22':('22.html','버스 실내 청소',interior),
 '/23':('23.html','내·외부 통합 관리',combined),
 '/27':('27.html','계약문의',regular),
 '/28':('28.html','서비스 진행절차',procedure),
 '/29':('29.html','견적문의',quote),
}

# Remove obsolete generated pages so old direct URLs no longer serve them.
for removed_page in ('15.html', '16.html'):
    removed_path = (DIST / removed_page).resolve()
    assert removed_path.parent == DIST.resolve()
    removed_path.unlink(missing_ok=True)

for route,(filename,title,render) in PAGES.items():
    contents=render()
    page=f'''<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#1765cf"><title>{title} | BUS WASH</title><meta name="description" content="의정부 버스 세차 대행 BUS WASH. 버스 외부 세차, 실내 청소, 운수회사 정기 관리와 맞춤 견적 안내."><link rel="stylesheet" href="{FONT}"><link rel="stylesheet" href="/bus.css"><script src="/bus.js" defer></script></head><body><a class="skip-link" href="#main-content">본문 바로가기</a>{header(route)}<main id="main-content">{contents}</main>{footer()}</body></html>'''
    (DIST/filename).write_text(page,encoding='utf-8')

# This site does not collect or transmit enquiries; do not reuse the reference's policy.
(DIST/'privacy.html').write_text('''<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>문의 안내 | BUS WASH</title><link rel="stylesheet" href="/bus-fonts.css"><link rel="stylesheet" href="/bus.css"></head><body>'''+header('')+'''<main class="container content-section"><h1>문의 화면 안내</h1><p>견적문의는 전화로 안내합니다. 전화번호: 000-0000-0000. 웹사이트에서 문의 내용을 수집하거나 저장하지 않습니다.</p><a href="/29">견적문의로 이동</a></main>'''+footer()+'''<script src="/bus.js"></script></body></html>''',encoding='utf-8')
(DIST/'search-index.json').write_text(json.dumps([{'title':title,'url':route,'text':f'{title} BUS WASH 버스 의정부'} for route,(_,title,_) in PAGES.items()],ensure_ascii=False),encoding='utf-8')
print(f'Built BUS WASH: {len(PAGES)} content pages and enquiry notice.')
