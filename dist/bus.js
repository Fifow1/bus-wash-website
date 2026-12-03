const menuButton=document.querySelector('.menu-toggle');
const navigation=document.querySelector('.main-navigation');
menuButton?.addEventListener('click',()=>{
  const open=menuButton.getAttribute('aria-expanded')!=='true';
  menuButton.setAttribute('aria-expanded',String(open));
  menuButton.setAttribute('aria-label',open?'메뉴 닫기':'메뉴 열기');
  navigation?.classList.toggle('is-open',open);
});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape' && menuButton?.getAttribute('aria-expanded')==='true') menuButton.click();
});

const slides=[...document.querySelectorAll('.hero-slide')];
const dots=[...document.querySelectorAll('.hero-dots button')];
let activeSlide=0;
function showSlide(index){
  activeSlide=(index+slides.length)%slides.length;
  slides.forEach((slide,i)=>{slide.classList.toggle('is-active',i===activeSlide);slide.setAttribute('aria-hidden',String(i!==activeSlide));slide.querySelector('a')?.setAttribute('tabindex',i===activeSlide?'0':'-1');});
  dots.forEach((dot,i)=>{dot.classList.toggle('is-active',i===activeSlide);dot.setAttribute('aria-pressed',String(i===activeSlide));});
}
if(slides.length){
  showSlide(0);
  document.querySelector('.hero-prev')?.addEventListener('click',()=>showSlide(activeSlide-1));
  document.querySelector('.hero-next')?.addEventListener('click',()=>showSlide(activeSlide+1));
  dots.forEach((dot,i)=>dot.addEventListener('click',()=>showSlide(i)));
  let touchX;
  const hero=document.querySelector('.hero');
  hero.addEventListener('touchstart',event=>{touchX=event.changedTouches[0].clientX;},{passive:true});
  hero.addEventListener('touchend',event=>{const delta=event.changedTouches[0].clientX-touchX;if(Math.abs(delta)>50)showSlide(activeSlide+(delta<0?1:-1));},{passive:true});
}

