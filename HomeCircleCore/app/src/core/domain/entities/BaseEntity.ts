export default abstract class BaseEntity<TDto> {
  abstract toDto(): TDto;
}
