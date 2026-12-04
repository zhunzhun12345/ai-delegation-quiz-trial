const profiles = [
  ["日程调度员", "排计划、拆任务、盯截止时间", "你想少记几个截止日，也想知道今天先做什么。比起看一张写满事项的清单，你更想直接看到一份排得下的日程。", "把这些待办按截止时间和依赖关系排序，告诉我今天最该先做哪三件。"],
  ["资料整理助手", "录表、去重、归档和核对", "你最想省掉的是在窗口之间来回切换的时间。遇到命名混乱的文件或几版对不上的数据，你希望先得到一份能查、能对照的清单。", "把这些条目归成一张表，保留原始字段，把缺失值和疑似重复项标出来。"],
  ["表达搭档", "起草消息、改语气、写清重点", "你通常知道自己想说什么，写得自然又得体却很费时间。你希望 AI 给你一个能改的初稿，最后再用自己的口吻确认。", "把这段话改成两句自然的消息，保留我要对方回复的具体事项。"],
  ["信息研究员", "查出处、做对照、缩小选择范围", "你想把找资料的头几轮交出去。面对五花八门的说法，你最需要的是一份有来源、能点回去核对的总结。", "把这几个说法逐条对照，区分有原始出处的结论和目前无法核实的说法。"],
  ["生活管家", "备餐、采购、出行和家务安排", "你想腾出每天被琐事切走的时间。给出家里的食材、人数和可用时间之后，你更想拿到一份今天就能照着做的方案。", "用我冰箱里的食材排三顿晚饭，每顿 25 分钟内，并列出要补买的东西。"],
  ["创意合伙人", "破题、发散、做第一版草案", "你最想外包的是对着空白页发呆的时间。给你几条差异够大的思路，你就能挑中一条继续做。", "给我三个风格明显不同的开头，每个附一句示例，方便我选一个继续写。"]
];
const isTrial = document.body.dataset.mode === "trial";
const questions = isTrial ? trialQuestions : fullQuestions;
const app = document.querySelector("#app");
let answers = [];
let current = 0;

function rankAnswers(items, choices) {
  const offered = Array(profiles.length).fill(0);
  const picked = Array(profiles.length).fill(0);
  const first = Array(profiles.length).fill(Infinity);
  items.forEach(([, options], index) => {
    options.forEach(([type]) => offered[type]++);
    const [type] = options[choices[index]];
    picked[type]++;
    first[type] = Math.min(first[type], index);
  });
  return picked.map((count, type) => ({type, count, rate: count / offered[type]}))
    .filter(result => result.count > 0)
    .sort((a, b) => b.rate - a.rate || b.count - a.count || first[a.type] - first[b.type]);
}

function focusHeading() {
  app.querySelector("h1, h2").focus({preventScroll:true});
  window.scrollTo(0, 0);
}
function start() {
  answers = [];
  current = 0;
  showQuestion();
}
function showHome() {
    app.innerHTML = `<section class="panel home"><div><p class="tag">${isTrial ? "8 道独立情境题 · 约 1 分钟" : "40 道生活情境题 · 约 5 分钟"}</p><h1>你最想把哪件事<em>外包给 AI？</em></h1><p>有些事不难，就是老不想开始。今天可以少做一件，你会挑哪件？</p><div class="actions"><button id="start">开始${isTrial ? "试玩" : "测试"}</button>${isTrial ? "" : '<a class="button secondary" href="trial.html">先做 8 题试玩</a>'}</div></div><div class="art" aria-hidden="true"><div class="note"><span class="tape"></span><strong>今天还没做完的事</strong><ul><li>回那封拖了三天的邮件</li><li>把桌面截图收拾一下</li><li>想想晚上吃什么</li></ul><span class="margin-note">先划掉一件吧</span></div></div></section>`;
  document.querySelector("#start").onclick = start;
}
function showQuestion() {
  const [title, options] = questions[current];
  app.innerHTML = `<section class="panel question"><div class="tag progress-label"><span>第 ${current + 1} / ${questions.length} 题</span><span class="answered">已答 <span id="count">${answers.filter(Number.isInteger).length}</span> 题</span></div><progress aria-label="答题进度" max="${questions.length}" value="${answers.filter(Number.isInteger).length}"></progress><h2 tabindex="-1">${title}</h2><p>这件事，你最想让 AI 帮哪一步？</p><div class="options">${options.map(([, label], index) => `<button class="option" aria-pressed="${answers[current] === index}" data-choice="${index}"><span aria-hidden="true">${"ABC"[index]}</span>${label}</button>`).join("")}</div><div class="actions"><button class="secondary" id="back">上一题</button><button id="next" ${Number.isInteger(answers[current]) ? "" : "disabled"}>${current === questions.length - 1 ? "查看结果" : "下一题"}</button></div></section>`;
  const buttons = app.querySelectorAll(".option");
  buttons.forEach(button => button.onclick = () => {
    answers[current] = Number(button.dataset.choice);
    buttons.forEach(option => option.setAttribute("aria-pressed", option === button));
    const count = answers.filter(Number.isInteger).length;
    app.querySelector("#count").textContent = count;
    app.querySelector("progress").value = count;
    app.querySelector("#next").disabled = false;
  });
  app.querySelector("#back").onclick = () => {
    if (current === 0) showHome();
    else { current--; showQuestion(); }
  };
  app.querySelector("#back").textContent = current === 0 ? "返回首页" : "上一题";
  app.querySelector("#next").onclick = () => {
    if (!Number.isInteger(answers[current])) return;
    if (current === questions.length - 1) showResult();
    else { current++; showQuestion(); }
  };
  focusHeading();
}
function showResult() {
  const [primary, secondary] = rankAnswers(questions, answers);
  const [name, work, description, prompt] = profiles[primary.type];
  const copyText = `《你最想把哪件事外包给 AI？》\n我的 AI 分工是「${name}」\n我最想外包 ${work}\n第一条指令：${prompt}`;
  app.innerHTML = `<section class="panel result" data-profile="${primary.type}">
    <div class="result-heading">
      <p class="tag">${isTrial ? "试玩结果" : "测试结果"}</p>
      <h1 tabindex="-1">${name}</h1>
      <p class="task">${work}</p>
    </div>
    <div class="result-details">
      <div class="result-description">
        <p>${description}</p>
        ${secondary ? `<p class="runner-up">你也想外包 <strong>${profiles[secondary.type][0]}</strong> 的任务。</p>` : ""}
      </div>
      <div class="prompt-note">
        <strong>交给 AI 的第一句话</strong>
        <blockquote>${prompt}</blockquote>
      </div>
    </div>
    <div class="actions"><button id="copy">复制结果</button><button class="secondary" id="back">返回改选</button><button class="secondary" id="retry">重新测试</button></div>
    <div id="notice" role="status"></div>
  </section>`;
  app.querySelector("#copy").onclick = async () => {
    const notice = app.querySelector("#notice");
    try {
      await navigator.clipboard.writeText(copyText);
      notice.textContent = "已复制结果";
    } catch {
      notice.replaceChildren();
      const field = document.createElement("textarea");
      field.setAttribute("aria-label", "可手动复制的结果");
      field.value = copyText;
      field.readOnly = true;
      field.rows = 5;
      field.style.width = "100%";
      notice.append(field);
      field.focus();
      field.select();
    }
  };
  app.querySelector("#back").onclick = showQuestion;
  app.querySelector("#retry").onclick = start;
  focusHeading();
}
showHome();
