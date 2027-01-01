'use strict';
// ربط الجوال كيد تحكم. اللعبة لاعب واحد، فمكان واحد بس.
(()=>{
 if(!window.YBPad)return;
 YBPad.config({max:1,labels:{sq:'الميزة',x:'قفز',o:'زحلقة',tri:'سرعة'}});
 const open=()=>{unlock();YBPad.open()};
 $('phone').onclick=$('phonePause').onclick=open;
 // إذا انقطع الجوال وسط السباق نوقّف
 addEventListener('gamepaddisconnected',()=>{if(!dlg&&['run','countdown'].includes(mode))pause()});
})();
