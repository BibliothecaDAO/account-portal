import{j as t}from"./iframe-DHc8uDuj.js";import{I as o}from"./input-BDxG82EH.js";import{L as n}from"./label-CruB8_KF.js";import"./preload-helper-PPVm8Dsz.js";import"./index-CQTNeCOg.js";import"./index-CB8XLS9W.js";import"./index-BDfZUhXD.js";const b={title:"UI/Input",component:o,args:{placeholder:"0x…","aria-label":"Address"}},a={},e={args:{disabled:!0}},r={args:{"aria-invalid":!0,defaultValue:"abc"}},s={render:()=>t.jsxs("div",{className:"grid max-w-sm gap-2",children:[t.jsx(n,{htmlFor:"amount",children:"Amount"}),t.jsx(o,{id:"amount",type:"number",placeholder:"0.00"})]})},g=["Default","Disabled","Invalid","WithLabel"];a.parameters={...a.parameters,docs:{...a.parameters?.docs,source:{originalSource:"{}",...a.parameters?.docs?.source}}};e.parameters={...e.parameters,docs:{...e.parameters?.docs,source:{originalSource:`{
  args: {
    disabled: true
  }
}`,...e.parameters?.docs?.source}}};r.parameters={...r.parameters,docs:{...r.parameters?.docs,source:{originalSource:`{
  args: {
    "aria-invalid": true,
    defaultValue: "abc"
  }
}`,...r.parameters?.docs?.source}}};s.parameters={...s.parameters,docs:{...s.parameters?.docs,source:{originalSource:`{
  render: () => <div className="grid max-w-sm gap-2">
      <Label htmlFor="amount">Amount</Label>
      <Input id="amount" type="number" placeholder="0.00" />
    </div>
}`,...s.parameters?.docs?.source}}};export{a as Default,e as Disabled,r as Invalid,s as WithLabel,g as __namedExportsOrder,b as default};
