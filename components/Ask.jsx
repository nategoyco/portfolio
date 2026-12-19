// Converted from the original index.html. Markup only: behaviour lives in public/site.js
export default function Ask() {
  return (
    <><dialog id="ask" aria-labelledby="askh"><form data-at="1" noValidate><header><span id="stepn">{"1 of 2"}</span><button type="button" className="x" aria-label="Close">{"×"}</button></header>{"\n"}<div data-step="1"><h2 id="askh">{"What do you need?"}</h2><fieldset><legend>{"Pick as many as you like"}</legend><div className="chips" id="need"></div></fieldset><fieldset><legend>{"How often?"}</legend><div className="chips" id="how"></div></fieldset><div className="go"><button type="button" className="btn solid" id="nextstep">{"Next"}</button></div></div>{"\n"}<div data-step="2"><h2 id="where">{"Where should I reply?"}</h2><div id="tally"></div><div className="go"><button type="button" className="btn" id="back">{"Back"}</button></div></div></form>{"\n"}<div className="done" hidden tabIndex="-1"><h2></h2><p></p><div className="acts"></div></div></dialog></>
  );
}
