<template>
  <div :class="dateCls">
    <div v-if="noBorder" class="h-datetime-show text-hover">{{ showDate || showPlaceholder }}</div>
    <div v-else class="h-input h-datetime-show">
      <div v-if="inputable" class="h-datetime-input-range" @focusout="onRangeFocusOut">
        <input
          type="text"
          class="h-input h-datetime-input-start"
          :value="inputStart"
          :placeholder="startPlaceholder"
          :disabled="disabled"
          @input="inputStart = $event.target.value"
          @keydown.enter.prevent="onInputEnter"
          @keydown.esc.prevent="onInputEsc"
          @focus="onInputFocus"
          @click.stop="onInputClick"
        />
        <span class="h-datetime-input-separator">-</span>
        <input
          type="text"
          class="h-input h-datetime-input-end"
          :value="inputEnd"
          :placeholder="endPlaceholder"
          :disabled="disabled"
          @input="inputEnd = $event.target.value"
          @keydown.enter.prevent="onInputEnter"
          @keydown.esc.prevent="onInputEsc"
          @focus="onInputFocus"
          @click.stop="onInputClick"
        />
      </div>
      <input v-else type="text" class="h-input" :value="show" readonly :placeholder="showPlaceholder" :disabled="disabled" />
      <i class="h-icon-calendar"></i>
    </div>
    <div :class="datePickerCls" class="h-date-picker" @mousedown="onPanelMouseDown">
      <div v-if="isShow" class="h-date-container h-date-range-container">
        <div v-if="shortcuts.length > 0" class="h-date-shortcut">
          <div v-for="s of shortcuts" :key="s.title" @click="setShortcutValue(s)">{{ s.title }}</div>
        </div>
        <date-base
          ref="start"
          :value="nowDate"
          range="start"
          :option="startOption"
          :type="type"
          :now-view="nowView.start"
          :format="nowFormat"
          :start-week="startWeek"
          :range-end="rangeEnd"
          @updateView="updateView"
          @updateValue="setvalue"
          @changeView="changeView"
          @updateRangeEnd="updateRangeEnd"
        ></date-base>
        <date-base
          ref="end"
          :value="nowDate"
          range="end"
          :option="endOption"
          :type="type"
          :now-view="nowView.end"
          :format="nowFormat"
          :start-week="startWeek"
          :range-end="rangeEnd"
          @updateView="updateView"
          @updateValue="setvalue"
          @changeView="changeView"
          @updateRangeEnd="updateRangeEnd"
        ></date-base>
      </div>

      <div class="h-date-footer">
        <button type="button" class="h-btn h-btn-text h-btn-s" @click="clear">{{ hlang('h.common.clear') }}</button>
        <button type="button" class="h-btn h-btn-primary h-btn-s" @click="confirm">{{ hlang('h.common.confirm') }}</button>
      </div>
    </div>
  </div>
</template>
<script>
import manba from 'manba';

import config from 'heyui/utils/config';
import utils from 'heyui/utils/utils';
import Dropdown from 'heyui/plugins/dropdown';
import dateBase from 'heyui/components/date-picker/datebase';
import Locale from 'heyui/mixins/locale';
import message from 'heyui/plugins/message';
import parseDateInput from 'heyui/utils/date-input';

const prefix = 'h-datetime';

export default {
  name: 'HDateRangePicker',
  components: {
    dateBase
  },
  mixins: [Locale],
  props: {
    disabled: {
      type: Boolean,
      default: false
    },
    placement: String,
    type: {
      type: [String],
      default: 'date' // year, month, week
    },
    option: Object,
    format: String,
    noBorder: {
      type: Boolean,
      default: false
    },
    hasSeconds: {
      type: Boolean,
      default: false
    },
    placeholder: {
      type: String
    },
    modelValue: Object,
    startWeek: {
      type: Number,
      default: () => config.getOption('datepicker.startWeek')
    },
    bothChoose: {
      type: Boolean,
      default: false
    }
  },
  emits: ['update:modelValue', 'change', 'confirm', 'clear'],
  data() {
    return {
      paramName: config.getOption('datepicker.daterangeOptions.paramName'),
      nowDate: {
        start: '',
        end: ''
      },
      nowView: {
        start: manba(),
        end: manba().add(1, manba.MONTH)
      },
      rangeEnd: '',
      isShow: false,
      inputStart: '',
      inputEnd: '',
      inputFocus: false
    };
  },
  computed: {
    showPlaceholder() {
      return this.placeholder || this.hlang('h.datepicker.placeholder');
    },
    nowFormat() {
      let format = this.format || config.getOption('datepicker.format')[this.type];
      if (this.type == 'datetime' && this.hasSeconds) {
        format = config.getOption('datepicker.format.datetimesecond');
      }
      return format;
    },
    show() {
      if (!utils.isObject(this.modelValue)) {
        return '';
      }
      return `${this.modelValue.start || this.hlang('h.datepicker.start')} - ${this.modelValue.end || this.hlang('h.datepicker.end')}`;
    },
    /** 按日期筛选支持键盘录入；月/年/周等区间仍保持只读，避免改动既有账期口径 */
    inputable() {
      return this.type === 'date' && !this.disabled;
    },
    startPlaceholder() {
      return this.placeholder || this.hlang('h.datepicker.startPlaceholder');
    },
    endPlaceholder() {
      return this.placeholder || this.hlang('h.datepicker.endPlaceholder');
    },
    shortcuts() {
      return (this.option && this.option.shortcuts) || [];
    },
    dateCls() {
      return {
        [`${prefix}`]: true,
        [`${prefix}-range`]: true,
        [`${prefix}-input-border`]: !this.noBorder,
        [`${prefix}-disabled`]: this.disabled
      };
    },
    datePickerCls() {
      return {
        [`${prefix}-range-picker`]: true,
        [`${prefix}-has-shortcut`]: this.shortcuts.length > 0
      };
    },
    startOption() {
      return this.option;
    },
    endOption() {
      return this.option;
    }
  },
  watch: {
    // 深监听：父级常以 dateRange.value.start = x / Object.assign(dateRange.value, y) 原地回填，
    // 浅监听感知不到，输入框会停留在旧日期，与已刷新的数据不一致
    modelValue: {
      deep: true,
      handler() {
        // 用户正在输入时数据库变化不覆盖草稿，避免打字被打断
        if (this.inputFocus) {
          return;
        }
        this.parse(this.modelValue);
      }
    },
    disabled() {
      if (this.disabled) {
        this.dropdown.disabled();
      } else {
        this.dropdown.enabled();
      }
    }
  },
  beforeMount() {
    this.parse(this.modelValue);
  },
  beforeUnmount() {
    let el = this.el;
    if (el) {
      el.style.display = 'none';
      this.$el.appendChild(el);
    }
    if (this.dropdown) {
      this.dropdown.destory();
    }
  },
  mounted() {
    let that = this;
    this.$nextTick(() => {
      let el = (this.el = this.$el.querySelector(`.${prefix}>.h-datetime-show`));
      let content = this.$el.querySelector(`.h-date-picker`);
      this.dropdown = new Dropdown(el, {
        trigger: 'click',
        content,
        placement: this.placement,
        disabled: this.disabled,
        events: {
          show() {
            that.isShow = true;
            that.$nextTick(() => {
              that.initNowView();
            });
          },
          hide: () => {
            this.hide();
          }
        }
      });
    });
  },
  methods: {
    updateRangeEnd(string) {
      this.rangeEnd = string;
    },
    setShortcutValue(s) {
      let value = s.value.call(null);
      this.parse(value);
      this.updateValue(this.nowDate);
      this.confirm();
    },
    updateView(value, rangeType) {
      this.nowView[rangeType] = manba(value, this.nowFormat);
      if (this.nowView.start.time() >= this.nowView.end.time()) {
        if (rangeType == 'end') {
          this.nowView.start = manba(value, this.nowFormat).add(-1, manba.MONTH);
        } else {
          this.nowView.end = manba(value, this.nowFormat).add(1, manba.MONTH);
        }
      }
      this.dropdown.update();
    },
    changeView() {
      this.dropdown.update();
    },
    parseSingle(value, range) {
      if (utils.isObject(value) && value[this.paramName[range]]) {
        try {
          let nowValue = manba(value[this.paramName[range]], this.nowFormat);
          this.nowDate[range] = nowValue.format(this.nowFormat);
          return;
        } catch (evt) {}
      }
      this.nowDate[range] = '';
    },
    parse(value) {
      this.parseSingle(value, 'start');
      this.parseSingle(value, 'end');
      this.rangeEnd = this.nowDate.end;
      this.syncInput();
    },
    initNowView() {
      let start = manba();
      if (this.nowDate.start) {
        start = manba(this.nowDate.start, this.nowFormat);
      }
      let endRange = 1;
      this.nowView = {
        start,
        end: manba(start, this.nowFormat).add(endRange, manba.MONTH)
      };
      this.$refs.start.resetView();
      this.$refs.end.resetView();
    },
    confirm() {
      this.$emit('confirm');
      this.hide();
    },
    hide() {
      this.dropdown.hide();
      setTimeout(() => {
        // 手工编辑期间不回滚输入框草稿，否则刚输入的内容会被清掉
        if (this.inputFocus) {
          return;
        }
        this.parseValue(this.modelValue);
      }, 400);
    },
    syncInput() {
      this.inputStart = this.nowDate.start || '';
      this.inputEnd = this.nowDate.end || '';
    },
    parseInputDate(text) {
      const date = parseDateInput(text);
      if (date === '' || date === null) {
        return date;
      }
      return manba(new Date(date.year, date.month - 1, date.day)).format(this.nowFormat);
    },
    onInputFocus() {
      this.inputFocus = true;
      // 光标进入输入框即展开日历面板，手工输入与日历选择可并存
      this.openPanel();
    },
    onInputClick() {
      // 面板被 Esc / 回车收起后，点击输入框（焦点未变）需要重新展开
      this.openPanel();
    },
    openPanel() {
      if (!this.inputable || !this.dropdown || this.dropdown.isOpen) {
        return;
      }
      this.dropdown.show();
    },
    /**
     * 面板内部按下鼠标时保留输入框焦点：否则 input 先 blur，会把草稿当作失焦提交并收起面板，
     * 日历里的日期点选就变成了「点一次面板消失」。click 事件不受影响，日历/按钮照常响应。
     */
    onPanelMouseDown(event) {
      if (this.inputable && this.inputFocus) {
        event.preventDefault();
      }
    },
    onInputEnter() {
      if (this.commitInput(true)) {
        this.hide();
      }
    },
    onInputEsc() {
      this.syncInput();
      this.hide();
    },
    onRangeFocusOut(event) {
      let range = this.$el.querySelector('.h-datetime-input-range');
      if (event.relatedTarget && range && range.contains(event.relatedTarget)) {
        return;
      }
      // 焦点仍落在面板里时不提交、不收起
      if (event.relatedTarget && this.dropdown && this.dropdown.popNode && this.dropdown.popNode.contains(event.relatedTarget)) {
        return;
      }
      this.inputFocus = false;
      this.commitInput(false);
      // 点击页面其它位置由 dropdown 的全局 click 收起；键盘 Tab 移出组件时这里显式收起
      if (event.relatedTarget) {
        this.hide();
      }
      // 编辑期间父级的原地回填会被跳过，失焦后以父级当前值为准补齐，避免显示值与实际筛选条件长期不一致
      this.$nextTick(() => {
        const value = this.modelValue || {};
        if ((value.start || '') !== (this.nowDate.start || '') || (value.end || '') !== (this.nowDate.end || '')) {
          this.parse(value);
        }
      });
    },
    /**
     * @param {Boolean} warn 回车提交时提示错误；失焦提交只静默回退，避免切换筛选条件时频繁弹提示
     */
    commitInput(warn) {
      if (!this.inputable) {
        return false;
      }
      const start = this.parseInputDate(this.inputStart);
      const end = this.parseInputDate(this.inputEnd);
      if (start === null || end === null) {
        if (warn) {
          message.warn(this.hlang('h.datepicker.invalidDate'));
        }
        this.syncInput();
        return false;
      }
      if (this.bothChoose && (!start || !end)) {
        // 必须同时选择两端，单边输入不生效，草稿一并回退以免界面与生效值不一致
        if (warn) {
          message.warn(this.hlang('h.datepicker.dateRequired'));
        }
        this.syncInput();
        return false;
      }
      if (!start && !end) {
        // 两端都清空时与日历「清除」保持同一口径：不传空串，避免后端把 '' 当日期解析
        this.updateValue({});
        this.$emit('confirm');
        return true;
      }
      if (start && end && manba(start, this.nowFormat).time() > manba(end, this.nowFormat).time()) {
        if (warn) {
          message.warn(this.hlang('h.datepicker.dateOrder'));
        }
        this.syncInput();
        return false;
      }
      if (start === (this.nowDate.start || '') && end === (this.nowDate.end || '')) {
        this.syncInput();
        return true;
      }
      this.updateValue({start, end});
      this.$emit('confirm');
      return true;
    },
    clear() {
      this.$emit('clear');
      this.updateValue({});
      this.initNowView();
      this.hide();
    },
    setvalue(string, isEnd = false, range) {
      string = string || '';
      let lastDate = utils.copy(this.nowDate);
      if (!isEnd) {
        if (range == 'start') {
          lastDate.start = string;
        } else if (range == 'end') {
          lastDate.end = string;
        }
      } else {
        if (!lastDate.start) {
          lastDate.start = string;
        } else if (!lastDate.end) {
          lastDate.end = string;
        } else {
          lastDate.start = string;
          lastDate.end = '';
        }
      }
      if (isEnd && lastDate.start && lastDate.end && manba(lastDate.start, this.nowFormat).time() > manba(lastDate.end, this.nowFormat).time()) {
        let start = lastDate.start;
        lastDate.start = lastDate.end;
        lastDate.end = start;
      }
      if (this.bothChoose && (!lastDate.start || !lastDate.end)) {
        this.parseValue(lastDate);
        return;
      }
      this.updateValue(lastDate);
    },
    parseValue(value) {
      value = {
        [this.paramName.start]: value.start,
        [this.paramName.end]: value.end
      };
      this.parse(value);
    },
    updateValue(value) {
      value = {
        [this.paramName.start]: value.start,
        [this.paramName.end]: value.end
      };
      this.parse(value);
      this.$emit('update:modelValue', value);
      this.$emit('change', value);
      let event = document.createEvent('CustomEvent');
      event.initCustomEvent('setvalue', true, true, value);
      this.$el.dispatchEvent(event);
      this.dropdown.update();
    }
  }
};
</script>
