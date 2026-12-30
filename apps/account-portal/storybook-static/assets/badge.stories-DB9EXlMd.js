import{j as e}from"./iframe-DHc8uDuj.js";import{B as a}from"./badge-CgPsyEoN.js";import"./preload-helper-PPVm8Dsz.js";import"./index-BDfZUhXD.js";import"./index-CB8XLS9W.js";const c={title:"UI/Badge",component:a,args:{children:"Active"},argTypes:{variant:{control:"select",options:["default","secondary","destructive","outline","ghost","link"]}}},r={},t={render:()=>e.jsxs("div",{className:"flex flex-wrap gap-2",children:[e.jsx(a,{children:"Default"}),e.jsx(a,{variant:"secondary",children:"Secondary"}),e.jsx(a,{variant:"outline",children:"Outline"}),e.jsx(a,{variant:"destructive",children:"Closed"}),e.jsx(a,{variant:"outline",className:"border-trade-up/40 text-trade-up",children:"For"}),e.jsx(a,{variant:"outline",className:"border-trade-down/40 text-trade-down",children:"Against"})]})},l=["Default","Variants"];r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:"{}",...r.parameters?.docs?.source}}};t.parameters={...t.parameters,docs:{...t.parameters?.docs,source:{originalSource:`{
  render: () => <div className="flex flex-wrap gap-2">
      <Badge>Default</Badge>
      <Badge variant="secondary">Secondary</Badge>
      <Badge variant="outline">Outline</Badge>
      <Badge variant="destructive">Closed</Badge>
      <Badge variant="outline" className="border-trade-up/40 text-trade-up">
        For
      </Badge>
      <Badge variant="outline" className="border-trade-down/40 text-trade-down">
        Against
      </Badge>
    </div>
}`,...t.parameters?.docs?.source}}};export{r as Default,t as Variants,l as __namedExportsOrder,c as default};
